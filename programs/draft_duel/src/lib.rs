//! Draft Duel Anchor program.
//!
//! BE-03 scope: state accounts, initialize_config, create_table, join_table,
//! claim_payout. ER instructions (delegation, VRF deal, submit_draft,
//! lock_table, settle) and cancel_table land in BE-04 / BE-05.

use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

pub const TOKEN_POOL_SIZE: usize = 12;
pub const MIN_PLAYERS: u8 = 2;
pub const MAX_PLAYERS: u8 = 4;
pub const HAND_SIZE: usize = 5;
pub const PICKS_SIZE: usize = 3;
pub const BPS_DENOMINATOR: u64 = 10_000;
pub const ROUND_SECONDS: i64 = 300;

#[program]
pub mod draft_duel {
    use super::*;

    /// One-time setup. Stores the keeper key, USDC mint, fee and 12-token pool.
    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        keeper: Pubkey,
        fee_bps: u16,
        token_pool: [u8; TOKEN_POOL_SIZE],
    ) -> Result<()> {
        require!(fee_bps <= 1_000, DraftDuelError::FeeTooHigh);
        let config = &mut ctx.accounts.config;
        config.authority = ctx.accounts.authority.key();
        config.keeper = keeper;
        config.usdc_mint = ctx.accounts.usdc_mint.key();
        config.fee_bps = fee_bps;
        config.token_pool = token_pool;
        Ok(())
    }

    /// Host creates a table and its USDC vault (an ATA owned by the Table PDA).
    pub fn create_table(
        ctx: Context<CreateTable>,
        id: u64,
        entry_fee: u64,
        max_players: u8,
    ) -> Result<()> {
        require!(entry_fee > 0, DraftDuelError::InvalidEntryFee);
        require!(
            (MIN_PLAYERS..=MAX_PLAYERS).contains(&max_players),
            DraftDuelError::InvalidPlayerCount
        );

        let config = &ctx.accounts.config;
        let table = &mut ctx.accounts.table;
        table.id = id;
        table.host = ctx.accounts.host.key();
        table.status = Status::Open;
        table.entry_fee = entry_fee;
        table.max_players = max_players;
        table.player_count = 0;
        table.pot = 0;
        table.token_ids = config.token_pool;
        table.start_prices = [0; TOKEN_POOL_SIZE];
        table.end_prices = [0; TOKEN_POOL_SIZE];
        table.draft_deadline = 0;
        table.round_end = 0;
        table.rankings = [Pubkey::default(); MAX_PLAYERS as usize];
        table.claimed_count = 0;
        table.bump = ctx.bumps.table;

        Ok(())
    }

    /// Player joins an open table: pays the entry fee into the vault and gets a Seat.
    pub fn join_table(ctx: Context<JoinTable>) -> Result<()> {
        let table = &mut ctx.accounts.table;
        require!(table.status == Status::Open, DraftDuelError::TableNotOpen);
        require!(table.player_count < table.max_players, DraftDuelError::TableFull);

        let seat = &mut ctx.accounts.seat;
        seat.table = table.key();
        seat.player = ctx.accounts.player.key();
        seat.hand = [0; HAND_SIZE];
        seat.picks = [0; PICKS_SIZE];
        seat.locked = false;
        seat.submitted_at = 0;
        seat.score_bps = 0;
        seat.rank = 0;
        seat.claimed = false;
        seat.bump = ctx.bumps.seat;

        let fee = table.entry_fee;
        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.player_token_account.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.player.to_account_info(),
                },
            ),
            fee,
        )?;

        table.player_count = table.player_count.checked_add(1).ok_or(DraftDuelError::Overflow)?;
        table.pot = table.pot.checked_add(fee).ok_or(DraftDuelError::Overflow)?;

        Ok(())
    }

    /// Pays a settled seat from the vault using the 2/3/4-player split table.
    /// Split: 2 players [100%, 0]; 3 [70%, 30%, 0]; 4 [60%, 30%, 10%, 0].
    pub fn claim_payout(ctx: Context<ClaimPayout>) -> Result<()> {
        require!(
            ctx.accounts.table.status == Status::Settled,
            DraftDuelError::TableNotSettled
        );

        let player_count = ctx.accounts.table.player_count;
        let pot = ctx.accounts.table.pot;
        let table_id = ctx.accounts.table.id;
        let table_bump = ctx.accounts.table.bump;

        let seat = &mut ctx.accounts.seat;
        require!(!seat.claimed, DraftDuelError::AlreadyClaimed);
        require!(seat.table == ctx.accounts.table.key(), DraftDuelError::InvalidSeat);
        require!(seat.player == ctx.accounts.player.key(), DraftDuelError::InvalidSeat);
        require!(
            seat.rank >= 1 && seat.rank <= player_count,
            DraftDuelError::InvalidRank
        );

        let share_bps = payout_share_bps(player_count, seat.rank)?;
        let payout = ((pot as u128) * (share_bps as u128) / (BPS_DENOMINATOR as u128)) as u64;

        seat.claimed = true;
        ctx.accounts.table.claimed_count = ctx.accounts
            .table
            .claimed_count
            .checked_add(1)
            .ok_or(DraftDuelError::Overflow)?;

        if payout > 0 {
            let id_bytes = table_id.to_le_bytes();
            let seeds: &[&[u8]] = &[b"table", id_bytes.as_ref(), &[table_bump]];
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    Transfer {
                        from: ctx.accounts.vault.to_account_info(),
                        to: ctx.accounts.player_token_account.to_account_info(),
                        authority: ctx.accounts.table.to_account_info(),
                    },
                    &[seeds],
                ),
                payout,
            )?;
        }

        Ok(())
    }
}

/// Share of the pot for a rank (1-based), in basis points.
pub fn payout_share_bps(player_count: u8, rank: u8) -> Result<u64> {
    let shares: &[u64] = match player_count {
        2 => &[10_000, 0],
        3 => &[7_000, 3_000, 0],
        4 => &[6_000, 3_000, 1_000, 0],
        _ => return err!(DraftDuelError::InvalidPlayerCount),
    };
    if rank == 0 || rank as usize > shares.len() {
        return err!(DraftDuelError::InvalidRank);
    }
    Ok(shares[(rank - 1) as usize])
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum Status {
    Open,
    Dealing,
    Drafting,
    Live,
    Settled,
}

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub authority: Pubkey,
    pub keeper: Pubkey,
    pub usdc_mint: Pubkey,
    pub fee_bps: u16,
    pub token_pool: [u8; TOKEN_POOL_SIZE],
}

#[account]
#[derive(InitSpace)]
pub struct Table {
    pub id: u64,
    pub host: Pubkey,
    pub status: Status,
    pub entry_fee: u64,
    pub max_players: u8,
    pub player_count: u8,
    pub pot: u64,
    pub token_ids: [u8; TOKEN_POOL_SIZE],
    pub start_prices: [u64; TOKEN_POOL_SIZE],
    pub end_prices: [u64; TOKEN_POOL_SIZE],
    pub draft_deadline: i64,
    pub round_end: i64,
    pub rankings: [Pubkey; MAX_PLAYERS as usize],
    pub claimed_count: u8,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Seat {
    pub table: Pubkey,
    pub player: Pubkey,
    pub hand: [u8; HAND_SIZE],
    pub picks: [u8; PICKS_SIZE],
    pub locked: bool,
    pub submitted_at: i64,
    pub score_bps: i64,
    pub rank: u8,
    pub claimed: bool,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        init,
        payer = authority,
        space = 8 + Config::INIT_SPACE,
        seeds = [b"config"],
        bump
    )]
    pub config: Account<'info, Config>,
    #[account(constraint = usdc_mint.key() != Pubkey::default() @ DraftDuelError::InvalidMint)]
    pub usdc_mint: Account<'info, Mint>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(id: u64)]
pub struct CreateTable<'info> {
    #[account(mut)]
    pub host: Signer<'info>,
    #[account(seeds = [b"config"], bump)]
    pub config: Account<'info, Config>,
    #[account(
        init,
        payer = host,
        space = 8 + Table::INIT_SPACE,
        seeds = [b"table", id.to_le_bytes().as_ref()],
        bump
    )]
    pub table: Account<'info, Table>,
    #[account(
        init,
        payer = host,
        associated_token::mint = usdc_mint,
        associated_token::authority = table
    )]
    pub vault: Account<'info, TokenAccount>,
    #[account(constraint = usdc_mint.key() == config.usdc_mint @ DraftDuelError::InvalidMint)]
    pub usdc_mint: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct JoinTable<'info> {
    #[account(mut)]
    pub player: Signer<'info>,
    #[account(seeds = [b"config"], bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub table: Account<'info, Table>,
    #[account(
        init,
        payer = player,
        space = 8 + Seat::INIT_SPACE,
        seeds = [b"seat", table.key().as_ref(), player.key().as_ref()],
        bump
    )]
    pub seat: Account<'info, Seat>,
    #[account(constraint = usdc_mint.key() == config.usdc_mint @ DraftDuelError::InvalidMint)]
    pub usdc_mint: Account<'info, Mint>,
    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = player
    )]
    pub player_token_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = table
    )]
    pub vault: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ClaimPayout<'info> {
    #[account(mut)]
    pub player: Signer<'info>,
    #[account(seeds = [b"config"], bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub table: Account<'info, Table>,
    #[account(
        mut,
        seeds = [b"seat", table.key().as_ref(), player.key().as_ref()],
        bump = seat.bump
    )]
    pub seat: Account<'info, Seat>,
    #[account(constraint = usdc_mint.key() == config.usdc_mint @ DraftDuelError::InvalidMint)]
    pub usdc_mint: Account<'info, Mint>,
    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = table
    )]
    pub vault: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = player
    )]
    pub player_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[error_code]
pub enum DraftDuelError {
    #[msg("Fee is too high")]
    FeeTooHigh,
    #[msg("Entry fee must be greater than zero")]
    InvalidEntryFee,
    #[msg("Player count must be between 2 and 4")]
    InvalidPlayerCount,
    #[msg("Table is not open")]
    TableNotOpen,
    #[msg("Table is full")]
    TableFull,
    #[msg("Table is not settled")]
    TableNotSettled,
    #[msg("Payout already claimed")]
    AlreadyClaimed,
    #[msg("Invalid seat")]
    InvalidSeat,
    #[msg("Invalid rank")]
    InvalidRank,
    #[msg("Invalid mint")]
    InvalidMint,
    #[msg("Math overflow")]
    Overflow,
}
