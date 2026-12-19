## Resizing vs. Compression: Know the Difference

Two settings control how heavy an image file feels:

- **Dimensions (resizing)** change the number of pixels wide and tall—for example, reducing a 4000 × 3000 px phone photo to 1200 × 900 px.
- **Encoding quality (compression)** keeps the same pixel dimensions while discarding subtle color detail to shrink bytes on disk.

If an online form rejects your photo because it is too large in **KB or MB**, combining moderate resizing with the right file format usually gives far sharper results than dragging the quality slider down to extreme levels.

## Picking the Right Format (JPG, PNG, or WebP)

- **JPG (JPEG):** Best for photographs, portraits, ID scans, and natural scenes. Small file size, widely accepted by older government and job portals.
- **PNG:** Best for logos, crisp UI screenshots, diagrams, and images that require transparent backgrounds. Lossless, so photo files stay large.
- **WebP:** Best for modern websites and blogs. Delivers noticeably smaller sizes than JPG or PNG at comparable visual quality, though a few legacy upload portals still require JPG or PNG.

## Step-by-Step: Shrink a Photo for an Online Form

1. **Check the portal's rules first.** Note the allowed file format (usually JPG/JPEG or PNG), maximum size (for example 200 KB or 1 MB), and required dimensions if specified.
2. **Resize first if the original photo is huge.** Open [Image Resizer](/tools/image-resizer) and scale down unnecessarily large camera photos (such as 4000 px wide) to a practical size for the form.
3. **Compress the resized image.** Open [Image Compressor](/tools/image-compressor), choose **JPG** for photos or **WebP** for websites, and start around **70–80% quality**.
4. **Compare the preview and final file size.** Verify that text on ID cards, faces, or signatures remain sharp. Lower quality slightly only if you still need fewer kilobytes.
5. **Download and double-check the file extension** before uploading.

[tool-embed: image-compressor]

## Converting iPhone HEIC Photos

Many iPhones save photos in `.heic` format, which some web portals and older Windows forms refuse to accept. Use [HEIC to JPG](/tools/heic-to-jpg) to convert them into standard JPEG files before compressing or attaching them.

## Common Mistakes to Avoid

- **Uploading a PNG when a portal expects JPG:** A passport photo saved as PNG can easily exceed 1 MB even at modest dimensions. Converting it to JPG typically drops the size dramatically.
- **Compressing below readable quality:** Text on scanned documents should always stay legible at 100% zoom.
- **Using WebP for legacy forms:** If a portal only lists JPG/PNG, stick to JPG/PNG instead of WebP.

## Privacy Note

Standard compression, resizing, and format conversions (JPG, PNG, WebP, HEIC) run locally inside your browser using HTML5 Canvas and Web Workers. Your images are not sent to UTool servers for those operations. (Note: AI Background Remover uses a server-side API and is clearly labeled on its tool page.)

## Frequently Asked Questions

**Why did my compressed PNG end up bigger than my JPG?**  
PNG is lossless and is not designed for photographic grain and gradients. For photos, export as JPG or WebP.

**Does shrinking an image erase transparency?**  
JPG does not support transparency, so transparent pixels become a solid background. Keep PNG or WebP when you need transparent backgrounds.
