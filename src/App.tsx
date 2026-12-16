import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowLeft, ArrowLeftRight, Check, Copy, Download, FileArchive, Laptop2, Menu, Search, ShieldCheck, Smartphone, Wifi, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import './App.css'

type Asset = { name: string; url: string; size: number; downloads?: number }
type Release = {
  version: string
  date: string
  notes: string
  assets: Asset[]
  prerelease: boolean
  verified: boolean
}
type GithubRelease = {
  tag_name: string
  published_at: string | null
  body: string | null
  prerelease: boolean
  draft: boolean
  assets: { name: string; browser_download_url: string; size: number; download_count: number }[]
}

const repo = (import.meta.env.VITE_GITHUB_REPO?.trim() || 'nihar8262/SpendSpan') as string
const fallback: Release[] = [{
  version: '1.0.0',
  date: '2026-12-16',
  notes: 'First public Windows release with two-way laptop sharing, phone browser access, transfer controls, Nearby diagnostics, and a refreshed interface. The installer is unsigned and requires WebView2 Runtime.',
  assets: [{ name: 'SendSpan_1.0.0_x64_en-US.msi', url: 'https://github.com/nihar8262/SpendSpan/releases/download/v1.0.0/SendSpan_1.0.0_x64_en-US.msi', size: 8273920 }],
  prerelease: false,
  verified: false,
}]
const formatSize = (value: number) => value >= 1000000 ? (value / 1000000).toFixed(1) + ' MB' : value >= 1000 ? (value / 1000).toFixed(1) + ' KB' : value + ' B'
const downloadLabel = (asset: Asset) => asset.downloads === undefined ? null : `${asset.downloads.toLocaleString()} GitHub download${asset.downloads === 1 ? '' : 's'}`
const dateLabel = (value: string) => new Date(value + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
const releaseSummary = (notes: string) => notes.split('\n').map(line => line.trim()).find(line => line && !line.startsWith('#') && !line.startsWith('-')) || 'Read the release details.'
const releasePath = (version: string) => '/releases/v' + encodeURIComponent(version)
const checksumByVersion: Record<string, string> = { '1.0.0': '1E994CA7F75444F784F04981DB38EE3871CDA70B46B24C2D430886FB03BBADB4' }

function Logo({ light = false }: { light?: boolean }) {
  return <a className={'brand' + (light ? ' brand-light' : '')} href="/#top" aria-label="SendSpan home">
    <img src="/sendspan-logo.png" alt="" />
    <span>SendSpan</span>
  </a>
}

function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const privacy = kind === 'privacy'
  return <div className="document-shell"><header className="document-header"><Logo /><a href="/">Back to home</a></header><main className="document-main legal-copy">
    <p className="section-kicker">SENDSPAN</p><h1>{privacy ? 'Privacy Policy' : 'Terms of Use'}</h1><p className="document-lead">Last updated December 16, 2026</p>
    {privacy ? <>
      <section className="document-panel"><h2>What SendSpan does</h2><p>SendSpan is designed to move files directly between devices on the same local network. The SendSpan website does not receive the contents of files you transfer through the desktop app or phone browser. Transfer history is kept on the desktop device; it is not synced to this website.</p></section>
      <section className="document-panel"><h2>Website and release downloads</h2><p>This website is hosted on Vercel. The site requests public release information from GitHub in your browser. When you download an installer, your browser connects to GitHub. These providers may process network and request information, such as an IP address, under their own policies. See <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">Vercel’s privacy notice</a> and <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub’s privacy statement</a>.</p></section>
      <section className="document-panel"><h2>Accounts, analytics, and cookies</h2><p>SendSpan does not require an account on this website. The website source does not add a contact form, first-party analytics script, or advertising cookies. Hosting-provider infrastructure may still handle ordinary request data. We will update this page if those practices change.</p></section>
      <section className="document-panel"><h2>Local connections</h2><p>Nearby discovery advertises a device on the local network. Pairing and transfer require the actions and approvals described in the app. Other devices on that network may be able to observe discovery traffic; use SendSpan on networks you trust and compare security codes before approving a laptop.</p></section>
      <section className="document-panel"><h2>Questions</h2><p>For a privacy question, open an issue in the <a href="https://github.com/nihar8262/SpendSpan/issues" target="_blank" rel="noopener noreferrer">SendSpan repository</a>. Please do not post personal information, pairing secrets, or private file names in a public issue.</p></section>
    </> : <>
      <section className="document-panel"><h2>Using SendSpan</h2><p>SendSpan is provided for sharing files between devices you own or are authorized to use. You are responsible for the files you choose to send and for obtaining any permission required to share them. Do not use the app to transfer unlawful or harmful content.</p></section>
      <section className="document-panel"><h2>Local network and security</h2><p>Use SendSpan on a trusted local network. Confirm the displayed security code before approving a laptop, keep your operating system updated, and do not expose the transfer service directly to the internet. Transfer performance and availability depend on your devices and network.</p></section>
      <section className="document-panel"><h2>Downloads and compatibility</h2><p>Installers are published through GitHub Releases. Check the release details for supported platforms, prerequisites, checksums, and known limitations. The current Windows installer is unsigned, requires Microsoft Edge WebView2 Runtime, and does not update itself automatically. Back up important data before installing or upgrading.</p></section>
      <section className="document-panel"><h2>No guarantee</h2><p>The software and website are provided as available, without a promise of uninterrupted service, error-free transfers, or fitness for a particular purpose, to the extent permitted by applicable law. Verify important transfers before deleting the originals. Nothing here limits rights that cannot lawfully be excluded.</p></section>
      <section className="document-panel"><h2>Changes and questions</h2><p>We may update this page as the project develops. The date above identifies the latest revision. For questions, use the <a href="https://github.com/nihar8262/SpendSpan/issues" target="_blank" rel="noopener noreferrer">SendSpan repository</a>.</p></section>
    </>}
  </main><footer className="document-footer"><a href="/">Home</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer></div>
}

function App() {
  const [releases, setReleases] = useState<Release[]>(fallback)
  const [loading, setLoading] = useState(Boolean(repo))
  const [releaseError, setReleaseError] = useState('')
  const [query, setQuery] = useState('')
  const [channel, setChannel] = useState('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [downloadNotice, setDownloadNotice] = useState<Asset | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!repo) return
    const controller = new AbortController()
    fetch('https://api.github.com/repos/' + repo + '/releases?per_page=100', {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error('GitHub releases could not be loaded (' + response.status + ').')
      return response.json() as Promise<GithubRelease[]>
    }).then(data => {
      const mapped = data.filter(item => !item.draft).map(item => ({
        version: item.tag_name.replace(/^v/i, ''),
        date: (item.published_at || '').slice(0, 10),
        notes: item.body?.trim() || 'No release notes provided.',
        assets: item.assets.filter(asset => /\.(msi|exe|dmg|zip)$/i.test(asset.name)).map(asset => ({
          name: asset.name, url: asset.browser_download_url, size: asset.size, downloads: asset.download_count,
        })),
        prerelease: item.prerelease,
        verified: false,
      }))
      setReleases(mapped.length ? mapped : fallback)
      setReleaseError(mapped.length ? '' : 'No published GitHub releases yet.')
    }).catch(error => {
      if (error.name !== 'AbortError') setReleaseError(error.message || 'Unable to load releases.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  const visible = useMemo(() => releases.filter(release => {
    const matchesChannel = channel === 'all' || (channel === 'stable' ? !release.prerelease : release.prerelease)
    return matchesChannel && (release.version.toLowerCase().includes(query.toLowerCase()) || release.notes.toLowerCase().includes(query.toLowerCase()))
  }), [releases, query, channel])
  const latest = releases[0]
  const latestInstaller = latest?.assets.find(asset => /\.(msi|exe)$/i.test(asset.name))
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const detailVersion = path.startsWith('/releases/v') ? decodeURIComponent(path.slice('/releases/v'.length)) : ''
  const detailedRelease = detailVersion ? releases.find(release => release.version === detailVersion) : undefined
  useEffect(() => {
    document.title = path === '/privacy' ? 'Privacy Policy — SendSpan' : path === '/terms' ? 'Terms of Use — SendSpan' : detailVersion ? 'SendSpan ' + detailVersion + ' — Release details' : 'SendSpan — Share files across devices'
  }, [path, detailVersion])
  const beginDownload = (asset: Asset) => setDownloadNotice(asset)
  const downloadStatus = downloadNotice && <div className="download-notice" role="status"><Check size={20} /><div><strong>Download requested</strong><p>{downloadNotice.name} · {formatSize(downloadNotice.size)}. Check your browser’s downloads. If it did not start, <a href={downloadNotice.url} onClick={() => beginDownload(downloadNotice)}>try again</a>.</p></div><button aria-label="Dismiss download message" onClick={() => setDownloadNotice(null)}><X size={18} /></button></div>

  if (path === '/privacy' || path === '/terms') return <LegalPage kind={path === '/privacy' ? 'privacy' : 'terms'} />
  if (detailVersion) return <div className="document-shell"><header className="document-header"><Logo /></header><main className="document-main">
    <a className="detail-back" href="/#releases"><ArrowLeft size={17} /> Back to releases</a>
    {detailedRelease ? <><p className="section-kicker">RELEASE DETAILS</p><h1>SendSpan {detailedRelease.version}</h1><p className="document-lead">{releaseSummary(detailedRelease.notes)}</p><div className="document-meta"><span>{detailedRelease.date ? dateLabel(detailedRelease.date) : 'Date pending'}</span><span>{detailedRelease.prerelease ? 'Test build' : 'Public release'}</span><span>Windows x64</span></div><div className="document-panel"><h2>Download</h2>{detailedRelease.assets.length ? detailedRelease.assets.map(asset => <div className="detail-asset" key={asset.name}><div><strong>{asset.name}</strong><span>{formatSize(asset.size)} · Windows x64</span>{downloadLabel(asset) && <span>{downloadLabel(asset)}</span>}</div><Button className="detail-download" nativeButton={false} render={<a href={asset.url} onClick={() => beginDownload(asset)} />}>Download for Windows <Download size={17} /></Button></div>) : <p>No installer asset is available for this release.</p>}{downloadStatus}<p className="document-muted">This installer is unsigned and requires Microsoft Edge WebView2 Runtime. Automatic updates are not enabled.</p></div><section className="document-panel"><h2>What changed</h2><div className="release-prose">{detailedRelease.notes.split('\n').filter(Boolean).map((line, index) => line.startsWith('#') ? <h3 key={index}>{line.replace(/^#+\s*/, '')}</h3> : line.startsWith('- ') ? <p key={index} className="release-bullet">• {line.slice(2)}</p> : <p key={index}>{line}</p>)}</div></section><details className="document-panel verify-panel"><summary>Verify download</summary><p>Advanced users can compare the installer’s SHA-256 with the published value.</p>{checksumByVersion[detailedRelease.version] ? <div className="checksum"><code>{checksumByVersion[detailedRelease.version]}</code><button aria-label="Copy SHA-256 checksum" onClick={async () => { await navigator.clipboard.writeText(checksumByVersion[detailedRelease.version]); setCopied(true) }}>{copied ? 'Copied' : <><Copy size={16} /> Copy</>}</button></div> : <p>See the GitHub Release for verification details.</p>}</details></> : loading ? <p>Loading release…</p> : <><h1>Release not found</h1><p>Check the version or return to the release archive.</p></>}
  </main><footer className="document-footer"><a href="/">Home</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer></div>

  return <div id="top" className="site-shell">
    <div className="dark-stage">
      <header className="site-header">
        <Logo light />
        <nav className={menuOpen ? 'site-nav open' : 'site-nav'} aria-label="Main navigation">
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#releases" onClick={() => setMenuOpen(false)}>Releases</a>
          <a href="#compatibility" onClick={() => setMenuOpen(false)}>Compatibility</a>
        </nav>
        <Button className="header-download" nativeButton={false} render={<a href="#releases" />}>Get SendSpan <Download /></Button>
        <Button className="mobile-menu" variant="outline" size="icon" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</Button>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> LOCAL-FIRST FILE SHARING <span className="eyebrow-divider" /> WINDOWS DOWNLOAD</div>
            <h1 id="hero-title">From here<br /><span>to anywhere</span><br />on your network.</h1>
            <p className="hero-intro">Move files between laptops and phones on the same local network. No cloud upload in the middle—just a direct connection you approve.</p>
            <div className="hero-actions">
              <Button size="lg" className="primary-action" nativeButton={false} render={<a href="#releases" />}>Explore downloads <ArrowDownToLine /></Button>
              <Button size="lg" className="secondary-action" variant="outline" nativeButton={false} render={<a href="#how-it-works" />}>See how it works</Button>
            </div>
            <p className="hero-fine">Current build: {latest?.version || '—'} · Windows x64 · Unsigned installer</p>
          </div>
          <div className="hero-visual" role="img" aria-label="A laptop connected to another laptop and a phone across a local network">
            <div className="visual-grid" />
            <div className="visual-halo halo-one" /><div className="visual-halo halo-two" />
            <div className="connection-line line-one" /><div className="connection-line line-two" />
            <div className="device device-main"><span className="device-icon"><Laptop2 /></span><strong>Your laptop</strong><small>SendSpan is ready</small></div>
            <div className="device device-peer"><span className="device-icon"><Laptop2 /></span><strong>Nearby laptop</strong><small>Approve to connect</small></div>
            <div className="device device-phone"><span className="device-icon"><Smartphone /></span><strong>Your phone</strong><small>Scan to connect</small></div>
            <div className="visual-caption"><Wifi size={15} /> Same network <span /> Encrypted transfer</div>
          </div>
        </section>
        <div className="stage-footer"><span>ONE NETWORK. EVERY DEVICE.</span><span>SCROLL TO EXPLORE <span className="scroll-mark">↓</span></span></div>
      </main>
    </div>

    <section id="how-it-works" className="story-section">
      <div className="section-heading"><div><p className="section-kicker">THE IDEA</p><h2>Sharing without<br /><span>the detour.</span></h2></div><p>SendSpan keeps the exchange close to home. Discover a nearby laptop or open a one-time QR on your phone, approve the connection, then transfer directly.</p></div>
      <div className="feature-grid">
        <article className="feature-card"><div className="feature-art art-discover"><span className="orbit orbit-a" /><span className="orbit orbit-b" /><Laptop2 className="feature-center" /><Smartphone className="feature-satellite one" /><Laptop2 className="feature-satellite two" /></div><div className="feature-body"><span>01 / DISCOVER</span><h3>Find the right device</h3><p>Nearby laptops appear on the same local network. Phones can join through a QR code and browser.</p></div></article>
        <article className="feature-card"><div className="feature-art art-approve"><div className="approval-panel"><ShieldCheck /><span>Connection request</span><div className="approval-code">CODE · 428 917</div><div className="approval-confirm"><Check size={15} /> Compare and approve</div></div></div><div className="feature-body"><span>02 / APPROVE</span><h3>Stay in control</h3><p>Approve laptop requests and compare security codes before a peer can exchange files.</p></div></article>
        <article className="feature-card"><div className="feature-art art-transfer"><div className="transfer-mini"><div><FileArchive /><span>holiday-photos.zip</span><small>2.4 GB</small></div><i><b /></i><p>Sending directly <span>72%</span></p></div><ArrowLeftRight className="transfer-glyph" /></div><div className="feature-body"><span>03 / TRANSFER</span><h3>Move more, wait less</h3><p>Send files or folders without first uploading them to a third-party cloud service.</p></div></article>
      </div>
    </section>

    <section id="releases" className="release-section">
      <div className="release-inner">
        <div className="section-heading release-heading"><div><p className="section-kicker">DOWNLOAD CENTER</p><h2>Every release.<br /><span>One place.</span></h2></div><p>Find the newest Windows build, read what changed, and browse earlier versions. Availability reflects published GitHub releases.</p></div>
        <div className="latest-card">
          <div className="latest-copy"><Badge variant="secondary">LATEST AVAILABLE</Badge><h3>SendSpan {latest?.version || '—'}</h3><p>{latest ? releaseSummary(latest.notes) : 'Release details will appear here.'}</p><div className="latest-meta"><span>Windows x64</span><span>{latest?.date ? dateLabel(latest.date) : 'Date pending'}</span><span>{latest?.prerelease ? 'Test build' : 'Public release'}</span></div>{latest && <a className="release-detail-link" href={releasePath(latest.version)}>View release details</a>}</div>
          <div className="latest-action">{latestInstaller ? <Button size="lg" className="primary-action" nativeButton={false} render={<a href={latestInstaller.url} onClick={() => beginDownload(latestInstaller)} />}>Download for Windows <Download /></Button> : <Button size="lg" disabled>Installer not published yet</Button>}{latestInstaller ? <><strong className="installer-size">{formatSize(latestInstaller.size)} installer</strong><small>{loading ? 'Loading GitHub downloads…' : downloadLabel(latestInstaller) || 'GitHub count temporarily unavailable'} · {latestInstaller.name}</small></> : <small>No installer asset available.</small>}</div>
        </div>
        {downloadStatus}
        <div className="archive-top"><div><h3>Version archive</h3><p>Previously published builds and release notes</p></div><div className="archive-tools"><div className="search-wrap"><Search size={17} /><Input aria-label="Search releases" placeholder="Search versions or notes" value={query} onChange={event => setQuery(event.target.value)} /></div><Select value={channel} onValueChange={value => setChannel(value || 'all')}><SelectTrigger aria-label="Filter release channel"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All builds</SelectItem><SelectItem value="stable">Stable</SelectItem><SelectItem value="test">Test builds</SelectItem></SelectContent></Select></div></div>
        {releaseError && <p className="release-notice" role="status">{releaseError} Showing local release information.</p>}
        {loading ? <p className="empty-results">Loading releases…</p> : visible.length ? <div className="release-list">{visible.map(release => <article className="release-row" key={release.version}><div className="release-version"><span className="version-icon"><Download size={18} /></span><div><a href={releasePath(release.version)}><strong>Version {release.version}</strong></a><small>{release.date ? dateLabel(release.date) : 'Date pending'}</small>{release.assets[0] && <small>{formatSize(release.assets[0].size)}{downloadLabel(release.assets[0]) ? ' · ' + downloadLabel(release.assets[0]) : ''}</small>}</div></div><p>{releaseSummary(release.notes).slice(0, 160)}</p><div className="release-status"><Badge variant="outline">{release.prerelease ? 'Test build' : 'Public release'}</Badge>{release.assets.length ? <a href={release.assets[0].url} onClick={() => beginDownload(release.assets[0])} aria-label={'Download version ' + release.version}><Download size={17} /></a> : <span className="unavailable">No asset</span>}</div></article>)}</div> : <p className="empty-results">No releases match that search.</p>}
        <p className="archive-caveat">Older versions are listed for reference. A v0.1.15-to-v0.1.12 transfer was reported as working, but general mixed-version compatibility is not guaranteed.</p>
      </div>
    </section>

    <section id="compatibility" className="compat-section"><div className="compat-inner"><div><p className="section-kicker">PLATFORM SUPPORT</p><h2>Know before<br />you connect.</h2><p>Clear platform labels matter more than a long list of unchecked promises.</p></div><div className="compat-list"><div><span><Laptop2 /></span><div><h3>Windows 10 & 11</h3><p>x64 test installer. Requires Microsoft Edge WebView2 Runtime; physical-device checks are ongoing.</p></div><Badge>AVAILABLE</Badge></div><div><span><Smartphone /></span><div><h3>Phone browser</h3><p>Connect to a Windows host on the same network by scanning its one-time QR code.</p></div><Badge variant="outline">BROWSER ACCESS</Badge></div><div><span><Laptop2 /></span><div><h3>macOS desktop</h3><p>No native Mac build has been published or tested yet.</p></div><Badge variant="outline">PLANNED</Badge></div></div></div></section>

    <footer className="site-footer"><Logo /><p>Share files across devices.</p><span>Local network sharing · Windows x64 download available</span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="#top">Back to top</a></footer>
  </div>
}

export default App
