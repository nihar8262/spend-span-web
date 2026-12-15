import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowLeftRight, Check, Download, FileArchive, Laptop2, Menu, Search, ShieldCheck, Smartphone, Wifi, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import './App.css'

type Asset = { name: string; url: string; size: number }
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
  assets: { name: string; browser_download_url: string; size: number }[]
}

const repo = import.meta.env.VITE_GITHUB_REPO?.trim() as string | undefined
const fallback: Release[] = [{
  version: '0.1.15',
  date: '2026-12-15',
  notes: 'Nearby discovery diagnostics now show the advertised address and whether announcements were received, resolved, or rejected. Physical two-laptop verification is still pending.',
  assets: [],
  prerelease: true,
  verified: false,
}]
const formatSize = (value: number) => value >= 1048576 ? (value / 1048576).toFixed(1) + ' MB' : Math.round(value / 1024) + ' KB'
const dateLabel = (value: string) => new Date(value + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

function Logo({ light = false }: { light?: boolean }) {
  return <a className={'brand' + (light ? ' brand-light' : '')} href="#top" aria-label="SendSpan home">
    <img src="/sendspan-logo.png" alt="" />
    <span>SendSpan</span>
  </a>
}

function App() {
  const [releases, setReleases] = useState<Release[]>(fallback)
  const [loading, setLoading] = useState(Boolean(repo))
  const [releaseError, setReleaseError] = useState('')
  const [query, setQuery] = useState('')
  const [channel, setChannel] = useState('all')
  const [menuOpen, setMenuOpen] = useState(false)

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
          name: asset.name, url: asset.browser_download_url, size: asset.size,
        })),
        prerelease: item.prerelease,
        verified: false,
      }))
      setReleases(mapped.length ? mapped : fallback)
      setReleaseError(mapped.length ? '' : 'No published GitHub releases yet.')
    }).catch(error => {
      if (error.name !== 'AbortError') setReleaseError(error.message || 'Unable to load releases.')
    }).finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

  const visible = useMemo(() => releases.filter(release => {
    const matchesChannel = channel === 'all' || (channel === 'stable' ? !release.prerelease : release.prerelease)
    return matchesChannel && (release.version.toLowerCase().includes(query.toLowerCase()) || release.notes.toLowerCase().includes(query.toLowerCase()))
  }), [releases, query, channel])
  const latest = releases[0]
  const latestInstaller = latest?.assets.find(asset => /\.(msi|exe)$/i.test(asset.name))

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
            <div className="eyebrow"><span className="eyebrow-dot" /> LOCAL-FIRST FILE SHARING <span className="eyebrow-divider" /> WINDOWS TEST BUILD</div>
            <h1 id="hero-title">From here<br /><span>to anywhere</span><br />on your network.</h1>
            <p className="hero-intro">Move files between laptops and phones on the same local network. No cloud upload in the middle—just a direct connection you approve.</p>
            <div className="hero-actions">
              <Button size="lg" className="primary-action" nativeButton={false} render={<a href="#releases" />}>Explore downloads <ArrowDownToLine /></Button>
              <Button size="lg" className="secondary-action" variant="outline" nativeButton={false} render={<a href="#how-it-works" />}>See how it works</Button>
            </div>
            <p className="hero-fine">Current build: {latest?.version || '—'} · Windows x64 · Unsigned test release</p>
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
          <div className="latest-copy"><Badge variant="secondary">LATEST AVAILABLE</Badge><h3>SendSpan {latest?.version || '—'}</h3><p>{latest?.notes || 'Release details will appear here.'}</p><div className="latest-meta"><span>Windows x64</span><span>{latest?.date ? dateLabel(latest.date) : 'Date pending'}</span><span>{latest?.prerelease ? 'Test build' : 'Stable release'}</span></div></div>
          <div className="latest-action">{latestInstaller ? <Button size="lg" className="primary-action" nativeButton={false} render={<a href={latestInstaller.url} />}>Download for Windows <Download /></Button> : <Button size="lg" disabled>Installer not published yet</Button>}<small>{latestInstaller ? latestInstaller.name + ' · ' + formatSize(latestInstaller.size) : 'Publish a GitHub Release asset to enable downloads.'}</small></div>
        </div>
        <div className="archive-top"><div><h3>Version archive</h3><p>Previously published builds and release notes</p></div><div className="archive-tools"><div className="search-wrap"><Search size={17} /><Input aria-label="Search releases" placeholder="Search versions or notes" value={query} onChange={event => setQuery(event.target.value)} /></div><Select value={channel} onValueChange={value => setChannel(value || 'all')}><SelectTrigger aria-label="Filter release channel"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All builds</SelectItem><SelectItem value="stable">Stable</SelectItem><SelectItem value="test">Test builds</SelectItem></SelectContent></Select></div></div>
        {releaseError && <p className="release-notice" role="status">{releaseError} Showing local release information.</p>}
        {loading ? <p className="empty-results">Loading releases…</p> : visible.length ? <div className="release-list">{visible.map(release => <article className="release-row" key={release.version}><div className="release-version"><span className="version-icon"><Download size={18} /></span><div><strong>Version {release.version}</strong><small>{release.date ? dateLabel(release.date) : 'Date pending'}</small></div></div><p>{release.notes.split('\n')[0].replace(/^#+\s*/, '').slice(0, 160)}</p><div className="release-status"><Badge variant="outline">{release.prerelease ? 'Test build' : 'Stable'}</Badge>{release.assets.length ? <a href={release.assets[0].url} aria-label={'Download version ' + release.version}><Download size={17} /></a> : <span className="unavailable">No asset</span>}</div></article>)}</div> : <p className="empty-results">No releases match that search.</p>}
        <p className="archive-caveat">Older versions are listed for reference. Mixed-version laptop pairing has not been verified; use the same version on both laptops.</p>
      </div>
    </section>

    <section id="compatibility" className="compat-section"><div className="compat-inner"><div><p className="section-kicker">PLATFORM SUPPORT</p><h2>Know before<br />you connect.</h2><p>Clear platform labels matter more than a long list of unchecked promises.</p></div><div className="compat-list"><div><span><Laptop2 /></span><div><h3>Windows 10 & 11</h3><p>x64 test installer. Requires Microsoft Edge WebView2 Runtime; physical-device checks are ongoing.</p></div><Badge>AVAILABLE</Badge></div><div><span><Smartphone /></span><div><h3>Phone browser</h3><p>Connect to a Windows host on the same network by scanning its one-time QR code.</p></div><Badge variant="outline">BROWSER ACCESS</Badge></div><div><span><Laptop2 /></span><div><h3>macOS desktop</h3><p>No native Mac build has been published or tested yet.</p></div><Badge variant="outline">PLANNED</Badge></div></div></div></section>

    <footer className="site-footer"><Logo /><p>Share files across devices.</p><span>Local network sharing · Release downloads will appear when published.</span><a href="#top">Back to top</a></footer>
  </div>
}

export default App
