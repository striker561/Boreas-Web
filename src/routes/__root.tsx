import { Link, Outlet } from "@tanstack/react-router";
import { API_BASE } from "../api/client";
import { useHealthQuery } from "../queries/health";
import styles from "../components/Layout/TopBar.module.css";

export function RootShell() {
  const { connection, lastChecked, error, refresh } = useHealthQuery();

  return (
    <div className="app">
      <header className={styles.topBar}>
        <div className={styles.brand}>
          <img src="/logo.png" alt="Boreas" className={styles.logo} />
          <div className={styles.brandText}>
            <div className={styles.title}>Boreas</div>
            <div className={styles.subtitle}>debug workbench</div>
          </div>
          <nav className={styles.nav} aria-label="Main">
            <Link
              to="/"
              className={styles.navLink}
              activeProps={{ className: styles.navLinkActive }}
            >
              Workbench
            </Link>
            <Link
              to="/retention"
              className={styles.navLink}
              activeProps={{ className: styles.navLinkActive }}
            >
              Retention
            </Link>
          </nav>
        </div>

        <div className={styles.statusBar}>
          <span className={styles.pill}>
            <span
              className={`${styles.dot} ${styles[connection]}`}
              aria-hidden
            />
            {connection}
          </span>
          <span className={styles.pill}>api {API_BASE}</span>
          {lastChecked != null && lastChecked > 0 && (
            <span className={styles.pill}>
              {new Date(lastChecked).toLocaleTimeString()}
            </span>
          )}
          {error && <span className={styles.pillError}>{error}</span>}
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => refresh()}
          >
            Refresh
          </button>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
