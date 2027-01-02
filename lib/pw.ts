function list(value: unknown): any[] {
  return Array.isArray(value) ? value : []
}

function label(...values: unknown[]) {
  return values.find((v): v is string => typeof v === "string" && !!v.trim())?.trim()
}

export function catalogue(payload: any) {
  const batch = payload?.data?.batch ?? payload?.data ?? payload
  if (!Array.isArray(batch?.subjects)) return null

  const subjects: string[] = []
  const videos: { title: string, url: string, subject: string }[] = []
  const seen = new Set<string>()

  function previews(item: any, subject: string) {
    const entries = [
      ...list(item?.demoVideos), ...list(item?.previewVideos),
      item?.previewVideo, ...list(item?.lectures).filter(v => v?.isPublic === true)
    ]
    for (const v of entries) {
      const media = v?.videoDetails ?? v
      const src = label(media?.videoUrl, media?.url, v?.videoUrl, media)
      if (!src || v?.isPaid || media?.isPaid || v?.isPublic === false) continue
      try {
        const url = new URL(src)
        if (url.protocol !== "https:" || url.username || url.password || url.port ||
            !/(^|\.)(pw\.live|penpencil\.co|physicswallah\.live)$/i.test(url.hostname) ||
            !/\.(mp4|webm|m3u8)$/i.test(url.pathname) || seen.has(url.href)) continue
        seen.add(url.href)
        const title = label(v?.title, v?.name, media?.name) ?? "Lecture preview"
        videos.push({ title, url: url.href, subject })
      } catch {
        continue
      }
    }
  }

  for (const s of batch.subjects) {
    const name = label(s?.subjectId?.name, s?.subject?.name, s?.name, s?.subject, s)
    if (!name) continue
    subjects.push(name)
    previews(s, name)
  }
  previews(batch, "")
  return { name: label(batch.name, batch.title) ?? "PW batch", subjects, videos }
}
