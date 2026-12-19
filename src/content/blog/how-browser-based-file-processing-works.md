## Two Ways Online Tool Websites Work

When you use an online utility to edit a PDF, compress an image, or format code, the work generally happens in one of two places:

1. **Client-side (inside your browser):** Your browser downloads the tool's JavaScript or WebAssembly code once, then runs the operation directly on your own computer or phone using local memory and CPU. The input file stays on your device.
2. **Server-side (on a remote server):** Your browser uploads the file or text over HTTPS to a backend server or third-party API, which processes it and sends the result back.

Many websites blur this line. At UTool, we separate the two clearly so you can make informed choices before submitting any file.

## Technologies That Power Local Browser Tools

Modern browsers are far more capable than they were a decade ago. Several standard APIs allow everyday utilities to run cleanly without server uploads:

- **JavaScript & PDF Libraries (`pdf-lib`):** Lets tools like [Merge PDF](/tools/merge-pdf), [Split PDF](/tools/split-pdf), and [Image to PDF](/tools/image-to-pdf) read PDF byte arrays and assemble new documents directly in memory.
- **HTML5 Canvas & ImageBitmaps:** Powers [Image Compressor](/tools/image-compressor), resizing, and JPG/PNG/WebP format conversions inside the browser tab.
- **Web Crypto API (`crypto.getRandomValues`):** Generates unpredictable random passwords in [Password Generator](/tools/password-generator) using the browser's cryptographically secure random number generator.
- **WebAssembly (WASM):** Runs compiled low-level libraries at near-native speed inside the browser's security sandbox.

## When Server-Assisted Processing Is Still Necessary

Some tasks cannot run reliably or quickly inside a browser tab on every phone or laptop:

- **Optical Character Recognition (OCR)** via [PDF OCR](/tools/pdf-ocr) and [Image OCR](/tools/image-ocr)
- **AI writing, code explanation, summarization, and speech-to-text transcription**
- **AI background removal** on complex photographs
- **Network utilities & link redirection**, such as [DNS Lookup](/tools/dns-lookup), [IP Lookup](/tools/ip-lookup), and [URL Shortener](/tools/url-shortener)

On UTool, each tool page displays a **Processing Architecture** badge and a **Privacy & Security** section indicating whether that specific tool is *Browser-Native*, *Hybrid*, or *Server-Assisted*.

## How to Verify Whether a Tool Uploads Your File

If you ever want to confirm for yourself whether a browser-based tool uploads your document:

1. Open your browser's **Developer Tools** (F12 or right-click → Inspect).
2. Switch to the **Network** tab and clear existing entries.
3. Add a sample non-sensitive file and run the tool.
4. Check whether any large `POST` or `PUT` upload request leaves your browser while processing.

Local tools perform zero upload requests for the file content itself. (You may still see normal analytics or page-resource requests unrelated to your file.)

## Choosing Safely for Sensitive Files

- For confidential PDFs, contracts, internal JSON configs, or passwords, stick to **Browser-Native** tools.
- For server-assisted AI, OCR, or transcription tools, avoid uploading sensitive personal identifiers or regulated data, and review outputs carefully before sharing.
- Review UTool's full [Privacy Policy](/privacy) and [Cookies Policy](/cookies) anytime for details on Firebase accounts, analytics, and Google AdSense cookies.
