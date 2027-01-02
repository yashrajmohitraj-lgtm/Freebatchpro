import { catalogue } from "../../../lib/pw"

type Context = {
  request: Request
  env: { PW_TOKEN?: string, PW_CLIENT_ID?: string }
}

export async function onRequest({ request, env }: Context) {
  const reply = (body: unknown, status = 200) => Response.json(body, {
    status, headers: { "Cache-Control": "private, no-store" }
  })
  const error = (status: number, message: string) => reply({ message }, status)
  if (request.method !== "GET") return error(405, "Use GET.")
  const token = env.PW_TOKEN?.trim()
  const client = env.PW_CLIENT_ID?.trim()
  if (!token) return error(401, "PW lecture previews are unavailable. The site owner needs to configure PW_TOKEN.")
  if (!client) return error(503, "PW lecture previews are unavailable. The site owner needs to configure PW_CLIENT_ID.")
  const id = new URL(request.url).searchParams.get("id") ?? ""
  if (!/^[a-f0-9]{24}$/i.test(id)) return error(400, "Invalid or missing batch ID.")

  try {
    const r = await fetch(`https://api.penpencil.co/v3/batches/${id}/details`, {
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: `Bearer ${token}`,
        "client-id": client,
        "client-version": "1.0",
        "client-type": "WEB",
        Referer: "https://www.pw.live/",
        Origin: "https://www.pw.live",
        Accept: "application/json"
      }
    })
    if (r.status === 401) return error(401, "PW rejected the token. Check PW_TOKEN.")
    if (r.status === 403) return error(403, "PW denied access to this batch.")
    if (r.status === 404) return error(404, "PW could not find this batch.")
    if (!r.ok) return error(502, `PW returned HTTP ${r.status}. Try again later.`)
    const data = catalogue(await r.json())
    return data ? reply(data) : error(502, "PW returned an unrecognized subject list.")
  } catch {
    return error(502, "Could not load batch details from PW. Try again later.")
  }
}
