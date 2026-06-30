import { Link, Outlet } from "@tanstack/react-router";
import { API_BASE } from "../api/client";
import { useHealthQuery } from "../queries/health";
import styles from "../components/Layout/TopBar.module.css";

export function RootShell() {
  const { connection, lastChecked, error, refresh } = useHealthQuery();

  return (
    <div className="app">
      <header className={styles.topBar}>
        <div className={styles.left}>
          <img src="/logo.png" alt="Boreas" className={styles.logo} />
          <span className={`${styles.dot} ${styles[connection]}`} aria-hidden />
          <div>
            <div className={styles.title}>Boreas Debug Workbench</div>
            <div className={styles.subtitle}>
              background removal API debugger
            </div>
          </div>
          <nav className={styles.nav}>
            <Link
              to="/"
              className={styles.navLink}
              activeProps={{ className: styles.navLinkActive }}
            >
              workbench
            </Link>
            <Link
              to="/retention"
              className={styles.navLink}
              activeProps={{ className: styles.navLinkActive }}
            >
              retention
            </Link>
          </nav>
        </div>
        <div className={styles.right}>
          <span className={styles.mono}>api: {API_BASE}</span>
          <span className={styles.mono}>status: {connection}</span>
          {error && <span className={styles.mono}>err: {error}</span>}
          {lastChecked != null && lastChecked > 0 && (
            <span className={styles.mono}>
              checked: {new Date(lastChecked).toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => refresh()}
          >
            refresh health
          </button>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
