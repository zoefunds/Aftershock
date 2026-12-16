"use client";
import Link from "next/link";
import { Attribution } from "./ui";
import { applyReaderSettings } from "./reader-settings";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ChartNoAxesCombined,
  Network,
  History,
  Waves,
  Coins,
  NotebookPen,
  ArrowUpRight,
  BookOpen,
  Bell,
  Bookmark,
  Settings2,
  CircleHelp,
  Map,
  ChevronRight,
  FileText,
  FlaskConical,
  Layers3,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ScanLine,
  SquareActivity,
  X,
  ChevronDown,
} from "lucide-react";
const navigation = [
  { name: "Observatory", href: "/observatory", icon: Activity },
  { name: "Markets", href: "/markets", icon: ChartNoAxesCombined },
  { name: "DEX Intelligence", href: "/dex", icon: Network },
  { name: "Investigations", href: "/investigations", icon: ScanLine },
  { name: "Event Replay", href: "/event-replay", icon: History },
  { name: "Liquidity Flows", href: "/flows", icon: Waves },
  { name: "Token Intelligence", href: "/tokens", icon: Coins },
  { name: "Research Lab", href: "/research", icon: FlaskConical },
  { name: "Research Studio", href: "/studio", icon: NotebookPen },
  { name: "Published Reports", href: "/reports", icon: FileText },
];
const resources = [
  { name: "Start here", href: "/guide", icon: Map },
  { name: "Research updates", href: "/updates", icon: Bell },
  { name: "Saved research", href: "/workspace", icon: Bookmark },
  { name: "Reader settings", href: "/settings", icon: Settings2 },
  { name: "Data Integrity", href: "/integrity", icon: ScanLine },
  { name: "Methodology", href: "/methodology", icon: BookOpen },
  { name: "System status", href: "/status", icon: SquareActivity },
  { name: "Help and support", href: "/help", icon: CircleHelp },
];
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    [collapsed, setCollapsed] = useState(false),
    [workspaceOpen, setWorkspaceOpen] = useState(true),
    [referenceOpen, setReferenceOpen] = useState(() =>
      resources.some((item) => path.startsWith(item.href)),
    ),
    [time, setTime] = useState("UTC");
  const search = useRef<HTMLDialogElement>(null),
    menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    applyReaderSettings();
    const restoreNavigation = window.setTimeout(() =>
      setCollapsed(
        window.localStorage.getItem("aftershock-nav-collapsed") === "true",
      ),
    );
    window.addEventListener("aftershock-reader-settings", applyReaderSettings);
    window.addEventListener("storage", applyReaderSettings);
    return () => {
      window.clearTimeout(restoreNavigation);
      window.removeEventListener(
        "aftershock-reader-settings",
        applyReaderSettings,
      );
      window.removeEventListener("storage", applyReaderSettings);
    };
  }, []);
  const toggleNavigation = () => {
    setCollapsed((value) => {
      window.localStorage.setItem("aftershock-nav-collapsed", String(!value));
      return !value;
    });
  };
  useEffect(() => {
    if (path === "/") return;
    const update = () =>
      setTime(new Date().toISOString().slice(11, 19) + " UTC");
    update();
    const t = setInterval(update, 1000);
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.showModal();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      clearInterval(t);
      document.removeEventListener("keydown", key);
    };
  }, [path]);
  if (path === "/") return children;
  const links = (items: typeof navigation) =>
    items.map(({ name, href, icon: Icon }) => {
      const active = href === "/" ? path === "/" : path.startsWith(href);
      return (
        <Link
          key={href}
          href={href}
          className={"nav-link " + (active ? "active" : "")}
          title={name}
          aria-label={name}
          aria-current={active ? "page" : undefined}
          onClick={() => {
            menu.current?.close();
            if (resources.some((item) => item.href === href))
              setReferenceOpen(true);
          }}
        >
          <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
          <span>{name}</span>
          {active && <i />}
        </Link>
      );
    });
  const logo = (
    <Link className="brand" href="/" aria-label="AFTERSHOCK home">
      <svg aria-hidden="true" width="33" height="34" viewBox="0 0 42 40">
        <path
          d="M1 24h8l7-18 7 28 6-21 5 11h7"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinejoin="bevel"
        />
      </svg>
      <strong>AFTERSHOCK</strong>
    </Link>
  );
  const nav = (
    <>
      {logo}
      <div className="scope">
        <span className="sol-mark">
          <Waves size={21} strokeWidth={2.1} aria-hidden="true" />
        </span>
        <div>
          <b>Solana</b>
          <small>MAINNET BETA</small>
        </div>
      </div>
      <nav className="sidebar-nav" aria-label="Workspace">
        <button
          className="nav-label nav-section-toggle"
          type="button"
          aria-expanded={workspaceOpen}
          aria-controls="workspace-links"
          onClick={() => setWorkspaceOpen((open) => !open)}
        >
          <span>Workspace</span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        <div
          id="workspace-links"
          className="nav-section-links"
          hidden={!workspaceOpen && !collapsed}
        >
          {links(navigation)}
        </div>
        <button
          className="nav-label nav-section-toggle second"
          type="button"
          aria-expanded={referenceOpen}
          aria-controls="reference-links"
          onClick={() => setReferenceOpen((open) => !open)}
        >
          <span>Reference</span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        <div
          id="reference-links"
          className="nav-section-links"
          hidden={!referenceOpen && !collapsed}
        >
          {links(resources)}
        </div>
      </nav>
      <div className="sidebar-foot">
        <Layers3 size={16} />
        <span>
          Data infrastructure
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noreferrer"
          >
            CoinGecko API <ArrowUpRight size={12} />
          </a>
        </span>
      </div>
    </>
  );
  const current =
    [...navigation, ...resources].find((n) =>
      n.href === "/" ? path === "/" : path.startsWith(n.href),
    )?.name ??
    (path.startsWith("/pools")
      ? "Pool intelligence"
      : path.startsWith("/admin")
        ? "Operator console"
        : "Workspace");
  return (
    <div className={"shell " + (collapsed ? "collapsed" : "")}>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <aside>
        {nav}
        <div className="sidebar-bottom">
          <button
            className="sidebar-collapse"
            onClick={toggleNavigation}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={17} aria-hidden="true" />
            )}
            <span>{collapsed ? "Expand sidebar" : "Collapse sidebar"}</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-button collapse"
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={toggleNavigation}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
          <button
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            onClick={() => menu.current?.showModal()}
          >
            <Menu size={20} />
          </button>
          <span className="crumb-root">Workspace</span>
          <ChevronRight size={13} />
          <b>{current}</b>
          <button
            className="search-trigger"
            aria-label="Search workspace ⌘ K"
            onClick={() => search.current?.showModal()}
          >
            <Search size={15} />
            <span>Search workspace</span>
            <kbd>⌘ K</kbd>
          </button>
          <time suppressHydrationWarning>{time}</time>
        </header>
        <main id="main">{children}</main>
        <footer>
          <span>
            AFTERSHOCK{" "}
            <span className="muted">/ Solana market intelligence</span>
          </span>
          <Attribution />
          <Link href="/privacy">Privacy &amp; data rights</Link>
        </footer>
      </div>
      <dialog ref={menu} className="menu-dialog">
        <button
          className="close"
          onClick={() => menu.current?.close()}
          aria-label="Close navigation"
        >
          <X />
        </button>
        {nav}
      </dialog>
      <dialog ref={search} className="search-dialog">
        <div className="panel-head">
          <h2>Search workspace</h2>
          <button
            className="icon-button"
            onClick={() => search.current?.close()}
            aria-label="Close search"
          >
            <X size={18} />
          </button>
        </div>
        <form action="/search" onSubmit={() => search.current?.close()}>
          <label htmlFor="global-search">
            Token, pool address or report title
          </label>
          <input
            id="global-search"
            name="q"
            minLength={3}
            maxLength={100}
            required
            autoFocus
          />
          <button className="primary">Search records</button>
        </form>
      </dialog>
    </div>
  );
}
