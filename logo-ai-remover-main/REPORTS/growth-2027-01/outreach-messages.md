# Bellix digital PR and outreach drafts (2027-01-02)

Nothing here has been sent or posted. The full target list is in `backlink-opportunities.csv`.

Note: the project repository is public. Decide whether this file and the CSV should be committed.

## Strategy

### Angles

1. **Reference data.** The size and position table at https://www.bellix.us/guides/gemini-watermark-size-and-position. Its values come from the size catalog of the open-source engine Bellix builds on, not from Bellix's own measurements. Say so.
2. **A free option for lists.** No sign-up. Images are cleaned in the browser, with a server used only if that fails. Video takes MP4, MOV, WebM or MKV up to 500 MB, and some modes and formats use Bellix's video worker. Visible marks only.
3. **A factual correction.** Some pages say browser removers can only crop or paint over the mark. Bellix's image tool reverses the blend of the visible mark, and a small denoising step can smooth the area afterwards.
4. **First-hand test (send only after deploy).** The 16-image test page returned 404 on 2027-01-02.
5. **Google's own switch comes first.** Say it in every pitch where the page misses it. It helps the reader and is honest.

### Order

1. Week 1: drafts 1 to 5 (the P1 rows).
2. Week 2: drafts 6 to 10.
3. Week 3: the two YouTube drafts (11 and 12), then community threads one at a time, only where the rules or a moderator allow it.
4. After the test page is live: journalists, starting with Tom's Guide and PCWorld, and only with that first-hand data.

### Rules

- **Disclosure:** every message says the sender works on Bellix. Community replies say it in the first line, with one link at most.
- **Follow-up:** one short follow-up after 7 days, then stop. A "no" or silence closes the row.
- **No payment, no link swaps, no requested anchor text.** A paid placement needs the owner's approval and must be marked as sponsored.
- **Do not claim:** SynthID removal, that video never leaves the device, that Bellix itself is open source, user numbers, rankings or "lossless" results.
- **Do not pitch** Bellix as a way round the missing setting in India, South Korea or Vietnam, where labelling rules apply.
- **Left out on purpose:** r/GeminiAI (its rules limit promotion to tools built on Google), Google's Gemini support forum (answers there treat removal as against policy), and pages published by competing tools.
- Reopen each page before sending. Update the `status` column after each send.

### Optional test paragraph (SEND ONLY AFTER DEPLOY)

Add this to drafts 2, 3, 4, 7 or 8 once https://www.bellix.us/research/gemini-watermark-cleanup-test loads:

> We also ran 16 of our own Gemini PNG images (four sizes) through the image tool. The sparkle was gone in all 16 on visual check, pixel size was unchanged, 0.109% to 0.18% of pixels changed, and the median time was 1.3 seconds on an Intel i5-6500T desktop. This is our own test, not an independent one, and it did not cover JPEG, WebP, cropped copies or video: https://www.bellix.us/research/gemini-watermark-cleanup-test

## Drafts

### 1. Peekwire
To: editorial@peekwire.com
Subject: One more tool for your Gemini watermark list

Hello,

I work on Bellix (https://www.bellix.us). Your "5 Gemini Watermark Removers worth knowing" compares removal method, formats, privacy, pricing and video handling, so here is Bellix on the same points:

- Method: reverses the blend of the visible mark, building on the open-source gemini-watermark-remover engine; a small denoising step can smooth the area. Video offers Restore or Crop.
- Formats: PNG, JPEG, WebP images; MP4, MOV, WebM, MKV video up to 500 MB, exported as MP4.
- Privacy: images are cleaned in the browser, with a server used only if that fails. Video runs in the browser, but some modes and formats use our video worker, which deletes the upload and keeps the result for 15 minutes.
- Price: free, no sign-up.
- Limit: visible marks only. SynthID stays.

If you edit the list again, would you test it and include it if it holds up?

[Your name], Bellix

### 2. Is It Watermarked
To: hello@isitwatermarked.com
Subject: A size table that matches your lighthouse measurement

Hello,

I work on Bellix (https://www.bellix.us). In your 30 December test you measured the star at about 96 pixels wide and about 64 pixels in from the edges on a 2688 by 1512 picture. That matches the 96 px mark and 64 px margin layout in our size table, although 2688 by 1512 is not one of the sizes listed there:
https://www.bellix.us/guides/gemini-watermark-size-and-position

The values come from the size catalog of an open-source engine we build on; we did not measure every size ourselves. If it helps your readers, you are welcome to cite or link it. If your files disagree with any row, I would like to know.

[Your name], Bellix

### 3. davidyat.es
To: via https://davidyat.es/about
Subject: Your two reverse alpha caveats

Hi David,

I work on Bellix (https://www.bellix.us). In "Death to the sparkle" you note that reverse alpha blending sometimes misses the mark's position and leaves a negative copy, and that it is weakest on white backgrounds.

For the first problem, two things may help readers: a table of mark size and margin by image size (https://www.bellix.us/guides/gemini-watermark-size-and-position, taken from the open-source engine's catalog), and a box you can aim at the corner in our free browser tool (https://www.bellix.us/image). I am not claiming it solves the white background case.

One update for the post: since 14 August, Gemini has a Media Watermark setting for new images in most countries.

If either link is useful, feel free to add it. If not, no problem.

[Your name], Bellix

### 4. AI Alleyway
To: info@aialleyway.com
Subject: A remover you could test against your own criteria

Hello,

I work on Bellix (https://www.bellix.us). Your Gemini watermark article says you did not test third-party removers, and that a reader who tries one should prefer a tool that processes on the device, needs no account and publishes its code.

Where Bellix stands: images are processed on your device, with a server used only if the browser step fails. There is no account. The image engine it builds on is open source (GargantuaX/gemini-watermark-remover, MIT). I am not claiming that all of Bellix is open source.

You ran your own checks for that piece, so I would rather you test it than take my word: https://www.bellix.us/image. It removes the visible sparkle only, and SynthID stays.

[Your name], Bellix

### 5. GitHub: awesome-free-tools-for-creators
Channel: pull request, one entry in `tools.json`. Run the repo's three checks first.

```json
{
  "name": "Bellix",
  "url": "https://www.bellix.us",
  "description": "Removes the visible Gemini sparkle from images and the visible Gemini or Veo mark from videos you own.",
  "category": "video",
  "freeNote": "Free, no sign-up: PNG, JPEG and WebP images; video up to 500 MB, exported as MP4. Invisible SynthID is not removed",
  "tags": ["watermark", "video", "image", "browser"]
}
```

PR description: "I work on Bellix, so please weigh this accordingly. It is free with no paid plan. Images are cleaned in the browser (server fallback); some video modes use a server. It removes visible marks only and is meant for files you made or may edit. Happy to close this if watermark cleanup is outside the list's scope."

### 6. AI Respo
To: https://airespo.com/pitch/
Subject: A no-credit option for your Gemini section

Hello Ngelekanyo,

I work on Bellix (https://www.bellix.us). Your list of free watermark removers names VisualGPT as the most focused Gemini option, with 10 free daily credits and no manual selection tools.

Bellix may be worth testing next to it: free with no sign-up or credits, you can aim the box at the corner mark, and images are cleaned in the browser (server only if that fails). It also handles the visible Gemini or Veo mark on video up to 500 MB. It does not remove SynthID or general watermarks.

Would you try it for your next update?

[Your name], Bellix

### 7. TotalMedia blog
To: support@totalmedia.ai
Subject: Your Gemini remover list and the video question

Hello,

I work on Bellix (https://www.bellix.us). Your list of 8 Gemini watermark tools is clear that it covers visible marks and not SynthID. Bellix follows the same line.

In "What About Gemini-Generated Videos?" you discuss enhancement. For readers who want the visible mark cleaned from a video they own, Bellix takes MP4, MOV, WebM or MKV up to 500 MB and exports MP4, free with no sign-up (https://www.bellix.us/video). Some modes and formats use our video worker.

If you update the article, would you consider it?

[Your name], Bellix

### 8. CheckIfItIsAI
To: via https://checkifitisai.com/about
Subject: A small correction on browser removers

Hello,

I work on Bellix (https://www.bellix.us). Your Gemini watermark guide is careful about what stays in a file, which is why I am raising one detail. It says a browser extension can only crop or paint over the sparkle, and that an online remover means uploading to a third party for the same crop or fill.

Some web tools work differently. Bellix's image tool runs in the browser and reverses the semi-transparent blend for the pixels under the mark instead of cropping the picture, and a small denoising step can smooth that area afterwards. A server is used only if the browser step fails. You can check the network tab while you test: https://www.bellix.us/image

Your point about SynthID stands: neither this tool nor an editor removes it. Would you consider adjusting those two lines?

[Your name], Bellix

### 9. Make Tech Easier
To: editorial@maketecheasier.com
Subject: Update for your Gemini watermark how-to (February)

Hello,

I work on Bellix (https://www.bellix.us). Your 18 February how-to by Karrar Haider predates a change readers would want: since 14 August, Gemini has a Media Watermark setting that turns the logo off for new images in most countries. I suggest adding it as the first method.

For existing images, Bellix is another option next to the one you recommend: free, no sign-up, images cleaned in the browser (server only if that fails), pixel size unchanged. The article mentions one square mark left at maximum zoom, so please test ours the same way before including it: https://www.bellix.us/image

[Your name], Bellix

### 10. Lidahtekno (Indonesian)
To: https://lidahtekno.com/contact-us/
Subject: Tambahan untuk artikel watermark Gemini Anda

Halo Norristiyo,

Saya bekerja di Bellix (https://www.bellix.us). Saya membaca artikel Anda tanggal 8 Agustus tentang cara menghilangkan watermark gambar Gemini: crop, penghapus objek di HP, dan Cleanup.pictures.

Ada pembaruan yang berguna untuk pembaca: sejak 14 Agustus 2026, Gemini punya pengaturan Media Watermark untuk mematikan logo pada gambar baru. Ini sebaiknya jadi langkah pertama.

Untuk gambar lama, Bellix bisa menjadi pilihan tambahan: gratis, tanpa daftar, gambar diproses di browser (server hanya dipakai jika proses di browser gagal), mendukung PNG, JPEG, dan WebP, dan ukuran piksel tidak berubah. Yang dihapus hanya tanda yang terlihat; SynthID tetap ada.

Silakan diuji sendiri sebelum memutuskan.

[Your name], Bellix

(English: I work on Bellix. Your 8 August article predates Gemini's Media Watermark setting, which should be step one. For older images Bellix is a free extra option; visible mark only, SynthID stays. Please test it first.)

### 11. AI PIPELINE (YouTube)
To: channel business enquiry at https://www.youtube.com/@aipipline
Subject: Follow-up idea for your Google Flow watermark video

Hi,

I work on Bellix (https://www.bellix.us). Your 22 July tutorial shows how to remove the Flow diamond mark with Shotcut. Two things your viewers might like in a follow-up:

1. Since August, Flow has a "Visible watermarking" setting that covers new clips in most countries.
2. For clips already made, Bellix is a free browser option with Restore or Crop, up to 500 MB, MP4 out. Some modes and formats use our server.

If you are curious, run the same clip through Shotcut and Bellix and show whichever result is better. There is no payment involved, and you are free to say what does not work.

[Your name], Bellix

### 12. Albert van Aken (YouTube)
To: channel contact at https://www.youtube.com/@AlbertvanAken
Subject: A fourth method for your Gemini comparison

Hi Albert,

I work on Bellix (https://www.bellix.us). In your March video you compared remove-watermark.mlaas.in, WatermarkRemover.io and Windows Photos on one Gemini image, and you reminded viewers about SynthID at the start.

If you revisit it, Bellix could be a fourth method on the same image: free, no sign-up, cleaned in the browser (server only if that fails), visible sparkle only. Gemini's Media Watermark setting, added in August, would also be worth a mention for new images.

No payment involved. Please judge it on the result.

[Your name], Bellix

## Short community reply (use only where allowed)

> I work on Bellix, so I'm biased. If it's a new image or clip, turn off Media Watermark in Gemini or Flow first (not available on every account or country). For a file you already made and own, https://www.bellix.us is free with no sign-up and cleans the visible mark only. SynthID stays. Check the corner at full size before you use it.

## Follow-up message

> Hello, I wrote last week about Bellix for your page on Gemini watermarks (I work on Bellix). No reply needed if it is not a fit. This is my only follow-up.
