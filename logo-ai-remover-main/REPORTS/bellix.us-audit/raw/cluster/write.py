import json
H='https://www.bellix.us'
G=H+'/guides/'
# keyword, cluster, intent, difficulty, opportunity, serp_features(observed), action, target
K=[
('bellix','brand','Navigational','Medium (shared name: bicycle bell, Polish medicine)','High','Product listings, encyclopedia near-matches; bellix.us not in returned links','Brand string consistent on site and in genuine profiles; verified operator details on /about',H+'/'),
('bellix watermark remover','brand','Navigational','Low','High','Third-party watermark tools and review directories; bellix.us not in returned links','Deploy new titles; request indexing; earn genuine listings',H+'/'),
('gemini watermark remover','core-remover','Transactional','High','Medium','Vendor tool pages, Chrome Web Store, GitHub, launch directories','Home owns the head term; /image and /video keep the image/video modifiers',H+'/'),
('gemini watermark remover free online','core-remover','Transactional','High','Medium','Vendor tools, Chrome extensions, GitHub-hosted free tool','State free, no sign-up (already local); keep one page',H+'/'),
('remove gemini watermark','core-remover','Transactional','High','Medium','News on official toggle, add-on/extension stores, vendor pages','Home as target; link to turn-off guide for new files',H+'/'),
('remove gemini watermark from image','image','Transactional','High','Medium','Vendor tool pages, how-to articles','/image is the tool target; image guide supports it',H+'/image'),
('how to remove gemini watermark from image','image','Informational','Medium','High','How-to articles, vendor guides (autocomplete seed)','Use the searcher verb "Remove" once in the guide H1',G+'remove-gemini-watermark-from-image'),
('remove gemini watermark from video','video','Transactional','High','Medium','Vendor tools, long blog posts, news','/video is the tool target',H+'/video'),
('how to remove gemini watermark from video','video','Informational','Medium','Medium','Vendor how-tos, settings news','Add a real before/after to the video guide; link to Veo guide',G+'remove-gemini-watermark-from-video'),
('veo watermark remover','veo','Transactional','High','Medium','Large vendor pages, per-model removers, directories','/video targets the term; Veo guide explains mark types',H+'/video'),
('how to remove veo watermark from video','veo','Informational','Medium','Medium','Vendor listicles and "methods" posts','Add real before/after of label and sparkle to Veo guide',G+'remove-veo-watermark-from-video'),
('how to turn off gemini watermark','official-setting','Informational','High (Google help and tech press)','Medium','Google help page first, tech news','Keep guide factual; win the "I cannot see the setting / old files" angle',G+'turn-off-gemini-watermark'),
('gemini media watermark setting not showing','official-setting','Informational','Low-Medium','High','Covered inside tech news only','Keep the eligibility section; add a question heading that matches the wording',G+'turn-off-gemini-watermark'),
('does removing gemini watermark remove synthid','trust','Informational','Medium','Medium','Tech news, vendor blogs, PyPI','Existing comparison guide; answer first in one sentence',G+'gemini-watermark-vs-synthid'),
('gemini watermark vs synthid','trust','Informational','Medium','Medium','Vendor blogs, news','Existing guide',G+'gemini-watermark-vs-synthid'),
('gemini watermark size and position','reference','Informational','Low-Medium','High','No official Google spec in results; developer write-ups','Deploy new table guide; verify rows against own files over time',G+'gemini-watermark-size-and-position'),
('gemini watermark not removed','troubleshooting','Informational','Low','Medium','No dedicated troubleshooting page seen in results','Deploy expanded guide; add example images of faint outline',G+'gemini-watermark-not-removed'),
('gemini watermark remover extension','extension','Transactional','High (store listings)','Conditional','Chrome Web Store and Firefox add-on listings dominate','Only if the Bellix extension is actually published: add store listing and an /extension page',None),
('best gemini watermark remover','comparison','Commercial','High','Low','Autocomplete seed; directories and vendor listicles','No self-ranking listicle; extend "Which option fits your file" honestly',G+'turn-off-gemini-watermark'),
('why does gemini add a watermark','explainer','Informational','Medium','Low','Autocomplete seed; not searched','Short section in the SynthID guide, no new page',G+'gemini-watermark-vs-synthid'),
('can gemini remove watermark from video','official-setting','Informational','Medium','Low','Autocomplete seed; not searched','One FAQ entry: setting affects new files only',G+'remove-gemini-watermark-from-video'),
('remove gemini watermark on phone','image','Informational','Unknown (not searched)','Medium','Not observed; inferred','Short mobile steps in the image guide, only after testing on a real phone',G+'remove-gemini-watermark-from-image'),
]
kws=[dict(keyword=k,cluster=c,intent=i,est_difficulty=d,opportunity=o,search_volume=None,difficulty_score=None,current_position=None,current_ranking='not observed in search-tool result links (not a Google rank)' if f.endswith('not in returned links') else 'unknown (no Search Console)',serp_features=f,recommended_action=a,target_url=t) for k,c,i,d,o,f,a,t in K]
# questions
Q=[
('How do I turn off the Gemini watermark?','live_serp_paa_fallback','autocomplete_or_forum','Informational','TOFU',True,G+'turn-off-gemini-watermark','numbered steps'),
('Why do I not see the Media Watermark setting?','','inferred_question','Informational','TOFU',True,G+'turn-off-gemini-watermark','short answer paragraph'),
('How do I remove the Gemini watermark from an image?','','autocomplete_or_forum','Transactional','BOFU',True,G+'remove-gemini-watermark-from-image','numbered steps with before/after'),
('Can I remove a Gemini watermark without cropping?','','autocomplete_or_forum','Commercial','MOFU',True,H+'/image','one-sentence answer'),
('Does removing the watermark reduce image quality or resolution?','','autocomplete_or_forum','Commercial','MOFU',True,G+'remove-gemini-watermark-from-image','FAQ answer'),
('Is it free, and do I need an account?','','autocomplete_or_forum','Commercial','BOFU',True,H+'/','one-sentence answer'),
('Are my images uploaded to a server?','','autocomplete_or_forum','Commercial','MOFU',True,H+'/image','short answer plus how to verify'),
('Does it remove SynthID or C2PA metadata?','','autocomplete_or_forum','Informational','MOFU',True,G+'gemini-watermark-vs-synthid','direct "No" plus explanation'),
('Can I use the image after removing the visible mark?','','autocomplete_or_forum','Informational','MOFU',True,G+'gemini-watermark-vs-synthid','short cautious answer with labelling caveat'),
('Where is the Gemini watermark and how big is it?','','autocomplete_or_forum','Informational','TOFU',True,G+'gemini-watermark-size-and-position','table'),
('Can I batch remove Gemini watermarks?','','autocomplete_or_forum','Transactional','BOFU',True,H+'/image','one-sentence answer'),
('Why is a faint outline or smudge still visible?','','inferred_question','Informational','MOFU',True,G+'gemini-watermark-not-removed','checklist with example images'),
('Can you remove the Veo watermark?','','autocomplete_or_forum','Transactional','MOFU',True,G+'remove-veo-watermark-from-video','answer first, then steps'),
('Why does Gemini add a watermark to images?','','autocomplete_or_forum','Informational','TOFU','partial',G+'gemini-watermark-vs-synthid','40-60 word definition'),
('How do I remove a Gemini watermark on a phone?','','inferred_question','Informational','MOFU',False,G+'remove-gemini-watermark-from-image','mobile steps'),
]
qs=[dict(question=q,source_type=s,intent=i,funnel_stage=f,answered_on_site=a,answered_on_site_basis='local build',target_url=t,serp_format=fmt) for q,_,s,i,f,a,t,fmt in Q]
comp=dict(selection_method='Domains that recurred across the category searches (remover, video, Veo) in the search tool, plus one free in-browser tool for a like-for-like comparison. Not a Google ranking. Pages fetched 1 January 2027.',
 competitors=['videoconverter.wondershare.com','vmake.ai','gemini-nano-banana-watermark-remover.github.io'],
 dimensions=[
 dict(dimension='Landing pages',bellix='Live: home, /image, /video, 5 guides. Local: adds /guides, /about, 2 guides',wondershare='Separate Gemini remover, Gemini how-to and Veo remover pages inside a large tool site',vmake='Gemini image page, Veo page, per-model video removers',github_tool='Single page'),
 dict(dimension='Depth and honesty',bellix='Formats, limits, audio handling, SynthID stated; size table local',wondershare='11 FAQs; states visible marks only',vmake='6 FAQs; states SynthID not altered',github_tool='6 FAQs; sizes 48/96 px'),
 dict(dimension='Proof',bellix='Image guide has one real before/after test; video and Veo guides have no images; no third-party mentions observed',wondershare='Displays a Trustpilot rating and six testimonials (not verified)',vmake='Before/after images, displayed ratings, six testimonials (not verified)',github_tool='Before/after images, open-source repo, network-tab check'),
 dict(dimension='Schema types seen in raw HTML',bellix='Organization, WebSite, SoftwareApplication, HowTo, Article, FAQPage, BreadcrumbList (see SCHEMA-REPORT.md)',wondershare='SoftwareApplication, Offer, AggregateRating, HowTo',vmake='SoftwareApplication, Offer, AggregateRating, FAQPage',github_tool='WebApplication, Offer'),
 dict(dimension='Tools and assets',bellix='Image batch plus video, both free',wondershare='Web plus desktop app; Gemini page is image only',vmake='Image page plus separate video tools',github_tool='Image only, batch'),
 dict(dimension='Pricing clarity',bellix='Free, no sign-up; terms page still mentions limits and possible paid plans (owner to confirm)',wondershare='"Try it free", limits not stated',vmake='Called free, limits not stated',github_tool='Free core, 9 USD Pro listed as coming soon')])
gaps=[
('Official Media Watermark setting','missing_page','TOFU','Top official answer for removal intent; live site has no page','guide','High','Done locally: deploy'),
('Gemini watermark size and position','missing_page','TOFU','No official spec in results; good citation candidate','reference table','High','Done locally: deploy'),
('Guides hub and About page','site_structure','MOFU','Topic hub and brand entity page','hub page','High','Done locally: deploy'),
('Real before/after evidence for video and Veo','missing_proof','MOFU','Video and Veo guides have no example images; competitors show them','own test stills with settings and date','High','Medium'),
('Brand presence off site','authority','TOFU','bellix.us not seen in results for brand queries','genuine directory and repo listings, verified profiles','High','Medium'),
('Contextual links from tool pages to new guides','internal_linking','MOFU','/image and /video do not link the setting guide; /image skips size and troubleshooting','in-content links','Medium','Low'),
('Question headings for setting eligibility and faint outline','on_page','TOFU','Long-tail with weak competition','H2 plus short answer','Medium','Low'),
('Mobile how-to','missing_section','MOFU','No local page mentions iPhone; demand unmeasured','section in image guide','Low','Low'),
('Chrome extension landing page (conditional)','missing_page','BOFU','Extension listings dominate that query; only a privacy page exists locally and no store link was found in site source','/extension page plus store listing','Low','Medium'),
('Why Gemini adds a watermark','missing_section','TOFU','Autocomplete seed; only partly answered','section in SynthID guide','Low','Low'),
]
gp=[dict(topic=a,gap_type=b,funnel_stage=c,why_it_matters=d,recommended_format=e,priority=f,effort=g,live_status='missing',local_status='fixed locally' if g.startswith('Done') else 'still open') for a,b,c,d,e,f,g in gaps]
cann=[
('gemini watermark','6 live / more locally','None harmful','Different intents: tool, how-to, troubleshooting, comparison, setting, size','Keep','not applicable'),
('remove gemini','/image, /video, both guides','Low-Medium','Live titles overlap (guide and tool both lead with remove). Local titles split "Free ... Remover Online" (tool) from "How to ..." (guide)','Keep both; guides link to tool with descriptive anchors','fixed locally'),
('watermark remover','/, /image, /video, Veo guide','Low','Local split: home = both media, /image = image, /video = video; Veo guide title now How to Clean','Keep split','fixed locally'),
('remove the gemini','/, two guides','None','H1 fragment; local H1s differ','Ignore','fixed locally'),
('gemini image','/, /image','None','Home covers image and video','Keep','not applicable'),
('remover remove','/image, /video','None','n-gram artifact of live "Remover - Remove" titles','Ignore','fixed locally'),
('remover remove gemini','/image, /video','None','Same artifact','Ignore','fixed locally'),
('veo watermark','video guide, Veo guide','Low-Medium','Video guide mentions Veo and has a Veo FAQ but does not link to the Veo guide','Video guide stays Gemini; add link to Veo guide','still open'),
('watermark from video','video guide, Veo guide','Low-Medium','Same pair','Same fix','still open'),
('watermark remover remove','/image, /video','None','Same artifact','Ignore','fixed locally'),
]
cn=[dict(phrase=a,pages=b,risk=c,assessment=d,action=e,local_status=f) for a,b,c,d,e,f in cann]
F=[
('High','Local build and llms files claim no AI models are used, which is false','/about text "does not use AI models or AI APIs"; /about meta description; public/llms.txt lines 7, 12, 26; public/llms-full.txt lines 9, 39, 52, 71. /image loads an FDnCNN ONNX denoiser (src/lib/geminiPrecisionEngine.ts). The live llms.txt does not contain the claim, so deploying would publish it.','Before deploy, replace with an accurate line: a small on-device denoising model may polish the result; no generative AI and no third-party AI API (confirm the video path first). Keep "AI" out of the brand.','still open'),
('High','Brand is not visible for its own name in the searches run','"Bellix" and "Bellix watermark remover bellix.us" returned no bellix.us link; the name also belongs to a bicycle bell and (from autocomplete) a Polish medicine. A bellix.us-only search returned just the home page, still titled "AI Watermark Remover". Search-tool index, not Google.','Deploy, submit sitemap in Search Console and Bing, request indexing of home; use "Bellix" plus "Gemini watermark" together in genuine directory, repo and profile listings; add verified operator details. Target "bellix watermark remover" and "bellix.us" first.','still open'),
('High','Live site lacks the setting guide, size reference, guides hub and About page','Live sitemap has 11 URLs; local sitemap has 16. Google help confirms the Media Watermark setting (AI Ultra needed only in India, South Korea, Vietnam).','Deploy the local build.','fixed locally'),
('Medium','Video and Veo guides have no example evidence','Prerendered HTML: image guide has before/after images; video and Veo guides carry only the shared chrome images, no <video>. Competitors show before/after.','Add real before/after stills from own test files for Gemini sparkle, Veo sparkle and Veo text label, with date and settings.','still open'),
('Medium','Tool pages barely link to the new guides; video guide does not link to the Veo guide','Local main content: /image links 2 guides (SynthID, image how-to); no link to turn-off, size or troubleshooting. /video has no turn-off link. Video guide has no Veo guide link.','/image: add turn-off, size-and-position, not-removed. /video: add turn-off. Video guide: add Veo guide and troubleshooting.','still open'),
('Medium','/video carries a large unrelated prompt gallery','Local /video: 546 of 1406 main-content words are the "Discover Inspirations" image-prompt library; one FAQ answers about image PNG/JPG downloads and another about the demonstration frames.','Owner decision (design must stay): consider moving the gallery off /video or keeping its text out of the server HTML; rewrite the two FAQ answers around video questions.','still open'),
('Medium','How-to H1s avoid the words searchers use','Local H1s: "How to Clean the Visible Gemini Watermark from an Image" and "... from a Video"; autocomplete and searches use "remove".','Use "How to Remove the Visible Gemini Watermark ..." once in each H1. Keep the visible-only wording.','still open'),
('Low','Keyword cannibalisation is minor','10 candidate pairs reviewed: 3 are n-gram artifacts, most are split by intent in the local titles. Only the video guide / Veo guide pair needs an action.','No merges or canonicals. See cannibalisation table.','fixed locally'),
('Low','Question coverage is good locally, with two gaps','13 of 15 mined questions answered in the local build; "why does Gemini add a watermark" partial, phone steps missing.','Add two short sections; no new pages.','still open'),
('Info','Official setting reduces future removal demand for some users','Google help: users outside India, South Korea and Vietnam are not plan-restricted; setting affects new media only and does not affect SynthID.','Position Bellix for files already saved and users without the setting; keep labelling-law caveat.','fixed locally'),
('Info','Do not copy competitor rating markup or testimonials','Wondershare and Vmake show AggregateRating and testimonials.','Add ratings only if real, collected and visible. Currently none.','not checked'),
]
fs=[dict(severity=a,title=b,evidence=c,fix=d,local_status=e) for a,b,c,d,e in F]
J=dict(category='Keyword clusters and content gaps',score=55,score_basis='Judgement for the live site; local build about 70. Not a measured metric.',findings=fs,
 keyword_opportunities=kws,paa_and_questions=qs,paa_data_source='question-mining fallback (search results, competitor FAQs, Stage 0 autocomplete); live Google PAA boxes were not visible',
 competitor_comparison=comp,content_gaps=gp,cannibalization=cn,websearches_used=12,
 not_checked=['Google ranking, positions, search volume, difficulty (no GSC or paid data)','Live PAA boxes and SERP layout','Indexing status','Competitor backlinks or traffic','Displayed competitor ratings'])
json.dump(J,open('findings/cluster.json','w',encoding='utf-8'),indent=1,ensure_ascii=False)

def t(h,rows):
    e=lambda x:str(x).replace('|','/')
    return '| '+' | '.join(h)+' |\n|'+'---|'*len(h)+'\n'+''.join('| '+' | '.join(e(c) for c in r)+' |\n' for r in rows)
P=lambda u:u.replace(H,'') if u else '-'
m=['# Keyword clusters and content gaps: bellix.us, 1 January 2027\n',
'Score: 55/100 live, about 70 for the local build. This is a judgement, not a measured metric.\n',
'12 web searches. The search tool is US-only and is not Google ranking. Search volume, difficulty scores and current positions are unmeasured (null). Difficulty and opportunity are qualitative.\n',
'## Findings\n',t(['Severity','Finding','Evidence','Fix','Local'],[(f['severity'],f['title'],f['evidence'],f['fix'],f['local_status']) for f in fs]),
'\n## Keyword opportunities\n',t(['Keyword','Cluster','Intent','Difficulty','Opportunity','Observed results','Action','Target'],[(k['keyword'],k['cluster'],k['intent'],k['est_difficulty'],k['opportunity'],k['serp_features'],k['recommended_action'],P(k['target_url'])) for k in kws]),
'\n## Questions\nQuestion-mining fallback (search results, competitor FAQs, Stage 0 autocomplete). Live PAA boxes were not visible. "Answered" refers to the local build.\n\n',
t(['Question','Source','Intent','Stage','Answered','Target','Format'],[(q['question'],q['source_type'],q['intent'],q['funnel_stage'],q['answered_on_site'],P(q['target_url']),q['serp_format']) for q in qs]),
'\n## Competitor snapshot\n'+comp['selection_method']+'\n\n',t(['Dimension','Bellix','Wondershare','Vmake','GitHub free tool'],[(d['dimension'],d['bellix'],d['wondershare'],d['vmake'],d['github_tool']) for d in comp['dimensions']]),
'\n## Content gap matrix\n',t(['Topic','Type','Stage','Why','Format','Priority','Effort','Local'],[(g['topic'],g['gap_type'],g['funnel_stage'],g['why_it_matters'],g['recommended_format'],g['priority'],g['effort'],g['local_status']) for g in gp]),
'\n## Cannibalisation\n',t(['Phrase','Pages','Risk','Assessment','Action','Local'],[(c['phrase'],c['pages'],c['risk'],c['assessment'],c['action'],c['local_status']) for c in cn]),
'''
## Hub and spoke (local build)
- Hub: /guides (links all 7 guides; every guide links back). Commercial destinations: /image and /video. Home owns the head term.
- Image: remove-from-image, size-and-position, not-removed.
- Video: remove-from-video, remove-veo.
- Official setting and trust: turn-off, vs-synthid.
- Contextual inbound links: every guide has at least 4; no orphan guides. /about has none from page content (footer only).
- Missing links: /image to turn-off, size-and-position, not-removed; /video to turn-off; video guide to Veo guide and not-removed.
- No new pages needed now, apart from the conditional extension page.

## Not checked
Google rankings and indexing, live PAA and SERP layout, search volumes, competitor backlinks and traffic, whether competitor ratings are genuine, whether the Chrome extension is published in a store.
''']
open('findings/cluster.md','w',encoding='utf-8').write('\n'.join(m))
print(len(kws),len(qs),len(gp),sum(q['answered_on_site'] is True for q in qs))
