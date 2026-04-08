import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'

const ACTIVITY_TYPES = ['Game', 'Practice', 'Season Summary', 'Training Session', 'Other']

interface Props {
  onFile: (file: File, activityType: string) => void
  loading?: boolean
}

export default function FileDropZone({ onFile, loading }: Props) {
  const [activityType, setActivityType] = useState('Practice')

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) onFile(accepted[0], activityType)
  }, [activityType, onFile])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'application/vnd.ms-excel': ['.xls'] },
    maxFiles: 1,
    disabled: loading,
  })

  return (
    <div className="flex gap-4 items-start">
      <div {...getRootProps()} className={`flex-1 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
        ${isDragActive ? 'border-[#1A5276] bg-blue-50' : 'border-gray-200 bg-white hover:border-[#1A5276]'}
        ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>
        <input {...getInputProps()} />
        <div className="text-3xl mb-2">📂</div>
        <div className="text-sm text-gray-500">
          {isDragActive ? 'Drop your file here' : 'Drag & drop a CSV or Excel file, or click to browse'}
        </div>
        <div className="text-xs text-gray-300 mt-1">.csv, .xlsx, .xls</div>
      </div>
      <div className="w-48">
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Activity Type</label>
        <select value={activityType} onChange={e => setActivityType(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5276] bg-white">
          {ACTIVITY_TYPES.map(a => <option key={a}>{a}</option>)}
        </select>
      </div>
    </div>
  )
}
