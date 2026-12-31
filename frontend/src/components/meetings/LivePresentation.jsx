
import {
  Eraser,
  FileText,
  Highlighter,
  Loader2,
  Pen,
  Presentation,
  Trash2,
  Undo2,
  Upload,
  X
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { ReactPptxViewer } from '@extend-ai/react-pptx'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { Document, Page, pdfjs } from 'react-pdf'

import '@extend-ai/react-pptx/styles.css'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker

const DrawingCanvas = ({
  strokes,
  onAddStroke,
  tool,
  color,
  brushSize
}) => {
  const canvasRef = useRef(null)
  const currentStrokeRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const parent = canvas.parentElement
    if (!parent) return

    const redrawCanvas = () => {
      const rect = parent.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1

      canvas.width = Math.max(1, Math.round(rect.width * dpr))
      canvas.height = Math.max(1, Math.round(rect.height * dpr))
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, rect.width, rect.height)

      strokes.forEach(stroke => {
        if (!stroke.points?.length) return

        ctx.beginPath()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'

        if (stroke.tool === 'eraser') {
          ctx.globalCompositeOperation = 'destination-out'
          ctx.lineWidth = stroke.brushSize
        } else {
          ctx.globalCompositeOperation = 'source-over'
          ctx.strokeStyle = stroke.color
          ctx.lineWidth = stroke.brushSize
          ctx.globalAlpha = stroke.tool === 'highlighter' ? 0.3 : 1
        }

        ctx.moveTo(
          stroke.points[0].x * rect.width,
          stroke.points[0].y * rect.height
        )

        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(
            stroke.points[i].x * rect.width,
            stroke.points[i].y * rect.height
          )
        }

        if (stroke.points.length === 1) {
          ctx.lineTo(
            stroke.points[0].x * rect.width + 0.1,
            stroke.points[0].y * rect.height + 0.1
          )
        }

        ctx.stroke()
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
      })
    }

    redrawCanvas()

    const observer = new ResizeObserver(redrawCanvas)
    observer.observe(parent)

    return () => observer.disconnect()
  }, [strokes])

  const getPoint = useCallback(event => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }

    const rect = canvas.getBoundingClientRect()

    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    }
  }, [])

  const handlePointerDown = event => {
    if (tool === 'select' || !canvasRef.current) return

    event.preventDefault()
    canvasRef.current.setPointerCapture(event.pointerId)

    currentStrokeRef.current = {
      tool,
      color,
      brushSize,
      points: [getPoint(event)]
    }
  }

  const handlePointerMove = event => {
    const stroke = currentStrokeRef.current
    const canvas = canvasRef.current

    if (!stroke || !canvas) return

    event.preventDefault()

    const point = getPoint(event)
    stroke.points.push(point)

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const points = stroke.points
    const previous = points[points.length - 2]

    ctx.beginPath()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = stroke.brushSize

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
    } else {
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = stroke.color
      ctx.globalAlpha = stroke.tool === 'highlighter' ? 0.3 : 1
    }

    ctx.moveTo(previous.x * rect.width, previous.y * rect.height)
    ctx.lineTo(point.x * rect.width, point.y * rect.height)
    ctx.stroke()

    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const handlePointerUp = event => {
    if (!currentStrokeRef.current) return

    const stroke = currentStrokeRef.current
    currentStrokeRef.current = null

    if (canvasRef.current?.hasPointerCapture(event.pointerId)) {
      canvasRef.current.releasePointerCapture(event.pointerId)
    }

    onAddStroke?.(stroke)
  }

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-20 touch-none"
      style={{
        cursor: tool === 'eraser'
          ? 'cell'
          : tool === 'select'
            ? 'default'
            : 'crosshair'
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    />
  )
}

const LazyPdfPage = ({
  pageNumber,
  pageWidth,
  pageRatio,
  rootRef,
  strokes,
  tool,
  color,
  brushSize,
  onAddStroke
}) => {
  const pageRef = useRef(null)
  const [isVisible, setIsVisible] = useState(pageNumber === 1)

  useEffect(() => {
    const element = pageRef.current
    const root = rootRef.current

    if (!element || !root) return

    if (!('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      entries => {
        setIsVisible(entries.some(entry => entry.isIntersecting))
      },
      {
        root,
        rootMargin: '1200px 0px',
        threshold: 0
      }
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [rootRef])

  const safeRatio = pageRatio > 0 ? pageRatio : 1 / 1.414

  return (
    <div
      ref={pageRef}
      className="relative mx-auto w-fit max-w-full overflow-hidden rounded-sm bg-white shadow-[0_15px_45px_rgba(0,0,0,0.35)]"
      style={{
        width: pageWidth,
        aspectRatio: `${1 / safeRatio}`
      }}
    >
      {isVisible && (
        <>
          <Page
            pageNumber={pageNumber}
            width={pageWidth}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            loading=""
          />

          <DrawingCanvas
            strokes={strokes}
            tool={tool}
            color={color}
            brushSize={brushSize}
            onAddStroke={onAddStroke}
          />
        </>
      )}

      <div className="absolute -bottom-6 left-0 right-0 text-center text-xs text-slate-400">
        Page {pageNumber}
      </div>
    </div>
  )
}

const LivePresentation = ({
  onClose,
  isHost,
  sharedPresentation,
  startPresentation,
  updatePresentationScroll,
  addPresentationStroke,
  undoPresentationStroke,
  clearPresentationStrokes
}) => {
  const fileInputRef = useRef(null)
  const scrollContainerRef = useRef(null)
  const applyingRemoteScrollRef = useRef(false)
  const lastSentScrollRef = useRef(0)
  const scrollFrameRef = useRef(null)

  const [numPages, setNumPages] = useState(0)
  const [pageSizes, setPageSizes] = useState([])
  const [pageWidth, setPageWidth] = useState(900)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tool, setTool] = useState('pen')
  const [color, setColor] = useState('#ef4444')
  const [brushSize, setBrushSize] = useState(3)

  const file = sharedPresentation?.file || null
  const fileType = sharedPresentation?.fileType || ''
  const fileName = sharedPresentation?.fileName || ''
  const strokes = sharedPresentation?.strokes || []

  useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    const updateWidth = () => {
      const availableWidth = container.clientWidth - 32
      setPageWidth(Math.max(280, Math.min(1000, availableWidth)))
    }

    updateWidth()

    const observer = new ResizeObserver(updateWidth)
    observer.observe(container)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setError('')
    setNumPages(0)
    setPageSizes([])
    setLoading(Boolean(file && fileType === 'pdf'))

    if (!file) {
      setLoading(false)
    }
  }, [file, fileType])

  useEffect(() => {
    const container = scrollContainerRef.current

    if (!container || !file) return

    applyingRemoteScrollRef.current = true

    const frame = requestAnimationFrame(() => {
      const maxScroll = container.scrollHeight - container.clientHeight
      const ratio = Math.max(
        0,
        Math.min(1, sharedPresentation?.scrollRatio || 0)
      )

      container.scrollTop = ratio * Math.max(0, maxScroll)

      requestAnimationFrame(() => {
        applyingRemoteScrollRef.current = false
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [sharedPresentation?.scrollRatio, file, numPages, pageSizes])

  useEffect(() => {
    return () => {
      if (scrollFrameRef.current) {
        cancelAnimationFrame(scrollFrameRef.current)
      }
    }
  }, [])

  const handleScroll = () => {
    const container = scrollContainerRef.current

    if (!container || applyingRemoteScrollRef.current || !file) return

    if (scrollFrameRef.current) {
      cancelAnimationFrame(scrollFrameRef.current)
    }

    scrollFrameRef.current = requestAnimationFrame(() => {
      const maxScroll = container.scrollHeight - container.clientHeight
      const ratio = maxScroll > 0
        ? container.scrollTop / maxScroll
        : 0

      if (Math.abs(ratio - lastSentScrollRef.current) < 0.008) return

      lastSentScrollRef.current = ratio
      updatePresentationScroll?.(ratio)
    })
  }

  const handleFileChange = async event => {
    const selectedFile = event.target.files?.[0]
    event.target.value = ''

    if (!selectedFile) return

    setError('')

    const extension = selectedFile.name.split('.').pop()?.toLowerCase()

    if (!['pdf', 'ppt', 'pptx'].includes(extension)) {
      setError('Only PDF, PPT and PPTX files are supported.')
      return
    }

    if (
      selectedFile.size === 0 ||
      selectedFile.size > 15 * 1024 * 1024
    ) {
      setError('Presentation file must be between 1 byte and 15 MB.')
      return
    }

    try {
      setLoading(true)

      const success = await startPresentation(selectedFile)

      if (success === false) {
        throw new Error('Unable to share presentation.')
      }

      setNumPages(0)
      setPageSizes([])
      lastSentScrollRef.current = 0

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0
      }
    } catch (err) {
      console.error('Presentation upload error:', err)
      setError(err.message || 'Unable to share presentation.')
    } finally {
      setLoading(false)
    }
  }

  const handleDocumentLoad = async pdf => {
    const totalPages = pdf.numPages

    setNumPages(totalPages)
    setError('')

    try {
      const sizes = await Promise.all(
        Array.from({ length: totalPages }, async (_, index) => {
          const page = await pdf.getPage(index + 1)
          const viewport = page.getViewport({ scale: 1 })

          return {
            width: viewport.width,
            height: viewport.height,
            ratio: viewport.height / viewport.width
          }
        })
      )

      setPageSizes(sizes)
    } catch (err) {
      console.error('PDF page size loading error:', err)

      setPageSizes(
        Array.from({ length: totalPages }, () => ({
          width: 1,
          height: 1.414,
          ratio: 1.414
        }))
      )
    }

    setLoading(false)
  }

  const handleDocumentError = err => {
    console.error('PDF loading error:', err)
    setLoading(false)
    setError(
      `Unable to open PDF: ${err?.message || 'Unknown PDF error'}`
    )
  }

  const addStroke = (stroke, pageNumber) => {
    addPresentationStroke?.({
      ...stroke,
      ...(pageNumber ? { pageNumber } : {})
    })
  }

  const closePresentation = () => {
    onClose?.()
  }

  const toolButtonClass = selected =>
    `flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 ${
      selected
        ? 'border-blue-400/40 bg-blue-600 text-white shadow-lg shadow-blue-950/30'
        : 'border-transparent bg-slate-800 text-slate-400 hover:border-slate-600 hover:bg-slate-700 hover:text-white'
    }`

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0b1120] text-white">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-700/70 bg-[#111827] px-3 py-3 shadow-lg sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${fileType === 'pdf' ? 'border-red-400/20 bg-red-500/10 text-red-400' : 'border-orange-400/20 bg-orange-500/10 text-orange-400'}`}>
            {fileType === 'pdf' ? (
              <FileText size={21} />
            ) : (
              <Presentation size={21} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-bold tracking-tight sm:text-base">
                Live Presentation
              </h2>
              {file && (
                <span className="hidden rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-400 sm:inline-flex">
                  Live
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-400 sm:text-xs">
              {fileName || 'Open a PDF or PowerPoint file'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isHost && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-blue-400/20 bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-950/20 transition-all hover:-translate-y-0.5 hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
            >
              <Upload size={16} />
              <span className="hidden sm:inline">Open File</span>
            </button>
          )}

          <button
            type="button"
            onClick={closePresentation}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-slate-400 transition-all hover:border-red-400/20 hover:bg-red-500/10 hover:text-red-400"
            title="Close presentation"
          >
            <X size={20} />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.ppt,.pptx,application/pdf"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {file && (
        <div className="z-30 flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-700/70 bg-[#151e2e] px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-1 rounded-xl border border-slate-700/70 bg-[#0f172a] p-1">
            <button
              type="button"
              onClick={() => setTool('pen')}
              className={toolButtonClass(tool === 'pen')}
              title="Pen"
            >
              <Pen size={17} />
            </button>

            <button
              type="button"
              onClick={() => setTool('highlighter')}
              className={toolButtonClass(tool === 'highlighter')}
              title="Highlighter"
            >
              <Highlighter size={17} />
            </button>

            <button
              type="button"
              onClick={() => setTool('eraser')}
              className={toolButtonClass(tool === 'eraser')}
              title="Eraser"
            >
              <Eraser size={17} />
            </button>
          </div>

          <div className="mx-1 hidden h-7 w-px bg-slate-700 sm:block" />

          <label className="flex h-9 items-center gap-2 rounded-xl border border-slate-700/70 bg-[#0f172a] px-2.5 text-[11px] font-medium text-slate-300">
            Color
            <input
              type="color"
              value={color}
              onChange={event => setColor(event.target.value)}
              disabled={tool === 'eraser'}
              className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent disabled:cursor-not-allowed disabled:opacity-40"
            />
          </label>

          <label className="flex h-9 items-center gap-2 rounded-xl border border-slate-700/70 bg-[#0f172a] px-2.5 text-[11px] font-medium text-slate-300">
            Size
            <input
              type="range"
              min="1"
              max="18"
              value={brushSize}
              onChange={event => setBrushSize(Number(event.target.value))}
              className="w-16 cursor-pointer accent-blue-500 sm:w-20"
            />
            <span className="min-w-4 text-right font-bold text-blue-400">
              {brushSize}
            </span>
          </label>

          <div className="mx-1 hidden h-7 w-px bg-slate-700 sm:block" />

          <div className="flex items-center gap-1 rounded-xl border border-slate-700/70 bg-[#0f172a] p-1">
            <button
              type="button"
              onClick={undoPresentationStroke}
              disabled={!strokes.length}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-all hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              title="Undo"
            >
              <Undo2 size={17} />
            </button>

            <button
              type="button"
              onClick={clearPresentationStrokes}
              disabled={!strokes.length}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-red-400 transition-all hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-30"
              title="Clear annotations"
            >
              <Trash2 size={17} />
            </button>
          </div>

          {fileType === 'pdf' && numPages > 0 && (
            <span className="ml-auto rounded-lg border border-slate-700/70 bg-[#0f172a] px-3 py-2 text-[10px] font-semibold text-slate-400">
              {numPages} Pages
            </span>
          )}
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-[#1b2433]"
      >
        {!file && (
          <div className="flex min-h-full flex-col items-center justify-center px-5 py-12 text-center">
            <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-blue-400/20 bg-gradient-to-br from-blue-500/15 to-indigo-500/10 shadow-[0_15px_45px_rgba(37,99,235,0.12)]">
              <div className="absolute inset-2 rounded-2xl border border-blue-400/10" />
              <Presentation size={42} className="text-blue-400" />
            </div>

            <span className="mb-3 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-300">
              ConnectMeet Presentation
            </span>

            <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {isHost ? 'Start your presentation' : 'Waiting for presentation'}
            </h3>

            <p className="mb-6 mt-2 max-w-md text-sm leading-6 text-slate-400">
              {isHost
                ? 'Share your ideas with everyone in the meeting. Upload a PDF or PowerPoint presentation to get started.'
                : 'The presenter has not shared a file yet. Your presentation will appear here when it is shared.'}
            </p>

            {isHost && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 rounded-xl border border-blue-400/20 bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-500 hover:shadow-blue-500/20"
              >
                <Upload size={18} />
                Choose File
              </button>
            )}

            <p className="mt-5 text-[11px] text-slate-500">
              Supported formats: PDF, PPT and PPTX · Maximum 15 MB
            </p>
          </div>
        )}

        {loading && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-700 bg-slate-900/90 px-8 py-7 shadow-2xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10">
                <Loader2 className="animate-spin text-blue-400" size={25} />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-white">
                  Loading presentation
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Please wait while your document is prepared...
                </p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mx-auto mt-6 flex max-w-lg items-start gap-3 rounded-2xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300 shadow-lg">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
              <X size={17} />
            </div>
            <p className="pt-1 leading-relaxed">{error}</p>
          </div>
        )}

        {file && fileType === 'pdf' && (
          <div className="flex min-h-full flex-col items-center gap-8 px-3 py-7 sm:px-5 sm:py-8">
            <Document
              file={file}
              onLoadSuccess={handleDocumentLoad}
              onLoadError={handleDocumentError}
              loading=""
              error=""
              className="flex w-full flex-col items-center gap-8"
            >
              {Array.from({ length: numPages }, (_, index) => {
                const pageNumber = index + 1
                const pageStrokes = strokes.filter(
                  stroke => stroke.pageNumber === pageNumber
                )
                const pageRatio = pageSizes[index]?.ratio || 1.414

                return (
                  <LazyPdfPage
                    key={`page_${pageNumber}`}
                    pageNumber={pageNumber}
                    pageWidth={pageWidth}
                    pageRatio={pageRatio}
                    rootRef={scrollContainerRef}
                    strokes={pageStrokes}
                    tool={tool}
                    color={color}
                    brushSize={brushSize}
                    onAddStroke={stroke => addStroke(stroke, pageNumber)}
                  />
                )
              })}
            </Document>
          </div>
        )}

        {file && ['ppt', 'pptx'].includes(fileType) && (
          <div className="relative min-h-full w-full overflow-hidden p-3 sm:p-5">
            <div className="relative mx-auto min-h-[400px] w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-700/70 bg-white shadow-2xl">
              <ReactPptxViewer
                source={file}
                mode="continuous"
                defaultZoom="fit-width"
                showThumbnails
                showToolbar={false}
              />

              <div className="pointer-events-none absolute inset-0 z-20">
                <div className="pointer-events-auto sticky top-0 h-[75vh] w-full">
                  <DrawingCanvas
                    strokes={strokes}
                    tool={tool}
                    color={color}
                    brushSize={brushSize}
                    onAddStroke={stroke => addStroke(stroke)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {file && fileType === 'pdf' && numPages > 0 && (
        <div className="flex shrink-0 items-center justify-center gap-2 border-t border-slate-700/70 bg-[#111827] px-3 py-2.5 text-[11px] font-medium text-slate-400">
          <Presentation size={14} className="text-blue-400" />
          Scroll vertically to view all {numPages} pages
        </div>
      )}
    </div>
  )
}

export default LivePresentation
