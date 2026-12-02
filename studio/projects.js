/*
 * CREATIVE STUDIO — PROJECT DATA
 * ------------------------------------------------------------------
 * This is the single file you edit to manage the public showcase.
 * (You can also use the in-page "Manage" panel, then Export and paste
 *  the result over this file.)
 *
 * Each project:
 *   id          unique string
 *   title       card title
 *   description short text shown on the card + in the detail view
 *   collection  'ai'      -> AI Creations     (generated with AI)
 *               'manual'  -> My Creations     (made by hand)
 *               'hybrid'  -> Hybrid Creations (AI elements + manual editing)
 *   category    one of CATEGORIES in studio/studio.js
 *   type        free text, e.g. "Short film", "Poster", "Podcast intro"
 *   tools       array of tool names
 *   media       { kind: 'image' | 'video' | 'audio', src: '', poster: '' }
 *               src / poster are file paths (put files in studio/media/) or URLs.
 *               Leave src empty to show a generated placeholder.
 *   link        optional external project URL
 *   color       accent colour (hex) used for the card glow
 *   year        optional
 *
 * The entries below are SAMPLE PLACEHOLDERS — replace or delete them.
 */
window.STUDIO_PROJECTS = [
  {
    id: 'sample-ai-1', title: 'Sample · Neon City Concept', collection: 'ai', category: 'Image Editing',
    type: 'AI concept art', tools: ['Image model of your choice'], year: 2026,
    description: 'Placeholder for an AI-generated concept image. Replace with your own render and prompt notes.',
    media: { kind: 'image', src: '', poster: '' }, link: '', color: '#a855f7'
  },
  {
    id: 'sample-ai-2', title: 'Sample · AI Promo Storyboard', collection: 'ai', category: 'Promotional Videos',
    type: 'AI-assisted video concept', tools: ['Text-to-video tool'], year: 2026,
    description: 'Placeholder for an AI-assisted promo concept or storyboard.',
    media: { kind: 'video', src: '', poster: '' }, link: '', color: '#ec4899'
  },
  {
    id: 'sample-manual-1', title: 'Sample · Event Highlight Reel', collection: 'manual', category: 'Video Production',
    type: 'Edited video', tools: ['DaVinci Resolve'], year: 2026,
    description: 'Placeholder for a manually shot and edited video. Add your file under studio/media/.',
    media: { kind: 'video', src: '', poster: '' }, link: '', color: '#22d3ee'
  },
  {
    id: 'sample-manual-2', title: 'Sample · Original Sound Design', collection: 'manual', category: 'Sound Design',
    type: 'Audio project', tools: ['DAW of your choice'], year: 2026,
    description: 'Placeholder for an audio piece. Set media.kind to "audio" and point src at an mp3/wav.',
    media: { kind: 'audio', src: '', poster: '' }, link: '', color: '#fb7185'
  },
  {
    id: 'sample-hybrid-1', title: 'Sample · Reel with AI Backgrounds', collection: 'hybrid', category: 'Instagram Reels',
    type: 'Hybrid reel', tools: ['AI backgrounds', 'Manual edit & grade'], year: 2026,
    description: 'Placeholder for a project where AI supplied elements and you finished the edit by hand.',
    media: { kind: 'video', src: '', poster: '' }, link: '', color: '#fb7a4f'
  },
  {
    id: 'sample-hybrid-2', title: 'Sample · Thumbnail Pack', collection: 'hybrid', category: 'YouTube Thumbnails',
    type: 'Thumbnail set', tools: ['AI base art', 'Manual compositing'], year: 2026,
    description: 'Placeholder for thumbnails built from AI art and finished manually.',
    media: { kind: 'image', src: '', poster: '' }, link: '', color: '#a855f7'
  }
];
