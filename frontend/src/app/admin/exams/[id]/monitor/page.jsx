import LiveExamMonitor from '../../../../../views/teacher/LiveExamMonitor'

export default async function Page({ params }) {
  const { id } = await params
  return <LiveExamMonitor examId={id} />
}
