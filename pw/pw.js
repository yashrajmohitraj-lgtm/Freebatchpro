"use strict"

const byId = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const batch = new URLSearchParams({ id: params.get("id") || "" })
const msg = byId("msg")
const video = byId("v")

function fail(text) {
  msg.textContent = text
  msg.className = "error"
  msg.hidden = false
}

function row(target, value) {
  const li = document.createElement("li")
  li.append(value)
  byId(target).append(li)
}

function render(data) {
  byId("subjects").replaceChildren()
  byId("videos").replaceChildren()
  byId("subjectTitle").textContent = "Subjects"
  byId("videoTitle").hidden = false
  byId("videos").hidden = false
  byId("t").textContent = data.name
  for (const name of data.subjects) row("subjects", name)
  if (!data.subjects.length) row("subjects", "No subjects listed.")
  data.videos.forEach((item, i) => {
    const a = document.createElement("a")
    a.href = `/pw/player?${batch}&video=${i}`
    a.textContent = [item.subject, item.title].filter(Boolean).join(" · ")
    row("videos", a)
  })
  if (!data.videos.length) row("videos", "No public previews listed for this batch.")
  byId("l").hidden = false
}

async function play(items) {
  const index = params.get("video")
  const item = /^\d+$/.test(index) && items[Number(index)]
  if (!item) return fail("Lecture unavailable. Return to the batch and select a preview.")
  byId("t").textContent = item.title
  video.hidden = false
  video.onerror = () => fail("Playback failed. The preview may have expired or access was denied.")
  if (!/\.m3u8$/i.test(new URL(item.url).pathname) ||
      video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = item.url
    return
  }

  try {
    const { default: Hls } = await import("https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.mjs")
    if (!Hls.isSupported()) return fail("This browser cannot play HLS video.")
    const hls = new Hls()
    hls.on(Hls.Events.ERROR, (_, event) => {
      const code = event.response?.code
      if (code === 401 || code === 403) fail(`${code} — PW denied video access.`)
      else if (event.fatal) fail("Could not play the preview. Check your connection or try again.")
      else return
      hls.destroy()
    })
    hls.loadSource(item.url)
    hls.attachMedia(video)
  } catch {
    fail("Could not load the HLS player.")
  }
}

async function localSubjects() {
  try {
    const response = await fetch("/pw/batches.json")
    if (!response.ok) return
    const entries = await response.json()
    const entry = entries.find(item => item.id === batch.get("id"))
    if (!entry) return
    if (byId("l").hidden) byId("t").textContent = entry.name
    const exam = entry.name.match(/\b(JEE|NEET)\b/i)?.[1]?.toUpperCase()
    if (!exam) return
    const example = byId("example")
    example.onerror = () => { byId("clipError").hidden = false }
    example.src = "/pw/velocity.mp4"
    byId("practice").hidden = false
    if (!byId("l").hidden) return
    byId("subjectTitle").textContent = exam + " exam subjects"
    for (const subject of ["Physics", "Chemistry", exam === "JEE" ? "Mathematics" : "Biology"]) {
      row("subjects", subject)
    }
    byId("videos").hidden = true
    byId("videoTitle").hidden = true
    byId("l").hidden = false
  } catch {
    if (byId("l").hidden) byId("t").textContent = "PW batch"
  }
}

async function start() {
  if (!video) void localSubjects()
  if (video) byId("back").href = `/pw/batch?${batch}`
  try {
    const r = await fetch(`/api/pw/batch?${batch}`, { cache: "no-store" })
    const data = await r.json().catch(() => null)
    if (!r.ok) {
      const reason = [401, 403].includes(r.status) ? "Access denied." : "Batch request failed."
      return fail(`${r.status} — ${data?.message || reason}`)
    }
    msg.hidden = true
    if (video) await play(data.videos)
    else render(data)
  } catch {
    fail("Unable to load this batch. Check your connection and retry.")
  }
}

start()
