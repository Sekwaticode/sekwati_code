import { NextResponse, type NextRequest } from "next/server";
import { KIT_PATH_RE, brandKitStorage } from "@/lib/brand-kit";

export const dynamic = "force-dynamic";

// Opens or downloads one brand-kit file, for staff only.
//   ?path=quotes/x.pdf             open in the browser
//   ?path=quotes/x.pdf&download=1  save as a file
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") ?? "";
  const download = request.nextUrl.searchParams.has("download");
  if (!KIT_PATH_RE.test(path) || path === "manifest.json") {
    return new NextResponse("Not found", { status: 404 });
  }

  const storage = await brandKitStorage();
  if (!storage) return new NextResponse("Not found", { status: 404 });

  // Storage serves HTML as plain text, so quotes, invoices and emails are passed
  // through here to open as pages. The sandbox stops any script in them running.
  if (path.endsWith(".html") && !download) {
    const { data, error } = await storage.download(path);
    if (error || !data) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(await data.text(), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "sandbox allow-popups allow-modals",
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  }

  const name = path.split("/").pop()!;
  const { data, error } = await storage.createSignedUrl(path, 60, download ? { download: name } : undefined);
  if (error || !data) return new NextResponse("Not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
