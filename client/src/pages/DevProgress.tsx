import { Navigate } from 'react-router-dom'
import { ProgressDashboard } from '../components/dev/ProgressDashboard'
import { Watermark } from '../components/ui/Watermark'
import { DEV } from '../components/common/AppShell'

export default function DevProgress() {
  if (!DEV) return <Navigate to="/" replace />
  return (
    <div className="space-y-5">
      <Watermark word="Build" />
      <div><div className="label-caps text-[12px]">Dev only</div><h1 className="num text-silver-grad text-[44px] leading-none">Progress</h1></div>
      <ProgressDashboard />
    </div>
  )
}
