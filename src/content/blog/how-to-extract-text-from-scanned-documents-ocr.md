## What OCR Does (and When You Need It)

Optical Character Recognition (OCR) scans the pixels inside an image or non-selectable PDF and converts visible letters, numbers, and punctuation into editable, searchable text.

You need OCR when:
- You photographed a printed receipt, form, or book page with your phone.
- You received a scanned PDF where clicking or dragging your cursor cannot highlight individual words.
- You want to quote or reformat text from a screenshot without retyping it manually.

If you can already select and copy text from a PDF, you do **not** need OCR—a standard viewer or PDF tool preserves the exact digital text with zero recognition errors.

## Step-by-Step: Extract Text from a Scan

1. **Prepare a clean input.** Straighten rotated pages, crop out dark table borders, and make sure lighting is even. Skewed, blurry, or shadowed scans dramatically lower OCR accuracy.
2. **Choose the right UTool utility:**
   - For multi-page or single-page scanned PDFs, open [PDF OCR](/tools/pdf-ocr).
   - For JPG/PNG photos or screenshots, open [Image OCR](/tools/image-ocr).
3. **Run text extraction** and wait for the server-assisted OCR engine to return the recognized text.
4. **Proofread every critical field.** Pay special attention to look-alike characters such as `0` vs `O`, `1` vs `l` vs `I`, decimal points, dates, invoice numbers, and proper names.
5. **Copy or edit the text** using [Word Counter](/tools/word-counter), [Case Converter](/tools/case-converter), or [Diff Checker](/tools/diff-checker) if you need to clean up line breaks or compare against an earlier draft.

## Practical Tips for Higher Accuracy

- **Scan at adequate resolution:** Clear, high-contrast black text on a white background produces the cleanest results.
- **Avoid heavy shadows and curved spines:** Press pages flat and shoot straight down from above rather than at an angle.
- **Split huge documents first:** If you only need text from two pages of a 40-page scan, extract those pages first with [Split PDF](/tools/split-pdf).

## Important Privacy Disclosure

Unlike UTool's local browser utilities (such as Merge PDF, Split PDF, or Word Counter), **OCR requires server-side processing**. When you run PDF OCR or Image OCR, your file is transmitted over HTTPS to UTool's API endpoint and third-party OCR provider (OCR.space) solely to perform text recognition and return the output.

**Do not submit highly sensitive personal, medical, financial, or regulated documents** (such as government IDs with sensitive numbers, banking credentials, or confidential legal contracts) to server-assisted OCR tools unless you are comfortable with cloud API processing.

## Frequently Asked Questions

**Can OCR read handwriting?**  
Printed block text yields the most reliable output. Cursive or messy handwriting often contains recognition mistakes and always needs careful manual review.

**Why did OCR miss a column or scramble a table?**  
Multi-column layouts, stamps, and shaded table headers can confuse line ordering. Proofreading tables cell-by-cell against the original image is recommended.
