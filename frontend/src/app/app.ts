import { Component, inject } from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (!isPlanner()) {
      <a class="skip-link" href="#main">
        Zum Inhalt springen
      </a>

      <header class="site-header" style="display: none !important;">
        <a class="brand" routerLink="/" aria-label="MyGarden Startseite">
          <img src="/leaf.svg" width="34" height="34" alt="" />
          MyGarden<span class="brand-dot">.</span>
        </a>

        <nav aria-label="Hauptnavigation">
          <a
            routerLink="/"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            ariaCurrentWhenActive="page">
            Startseite
          </a>

          <a
            routerLink="/gardens"
            routerLinkActive="active"
            ariaCurrentWhenActive="page">
            Meine Gärten
          </a>
        </nav>

        <a class="button header-cta" routerLink="/gardens">
          Garten planen
        </a>
      </header>
    }

    <main id="main" tabindex="-1">
      <router-outlet />
    </main>

    @if (!isPlanner()) {
      <footer class="site-footer">
        <a class="brand" routerLink="/">
          <img src="/leaf.svg" width="28" height="28" alt="" />
          MyGarden<span class="brand-dot">.</span>
        </a>

        <span>Eine Idee. Dein Plan. Dein Garten.</span>
        <span>Ein Projekt der HTL Leonding</span>
      </footer>
    }
  `,
  styles: `
    .site-header,
    .site-footer {
      max-width: 1280px;
      margin: auto;
      padding: 1.4rem 3rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2rem;
    }

    .site-header {
      min-height: 92px;
    }

    nav {
      display: flex;
      gap: 2rem;
    }

    nav a {
      color: var(--muted);
      text-decoration: none;
      font-size: .9rem;
      padding: .6rem 0;
      border-bottom: 2px solid transparent;
    }

    nav a:hover,
    nav a.active {
      color: var(--forest);
      border-color: var(--forest);
    }

    .site-footer {
      min-height: 120px;
      border-top: 1px solid var(--line);
      font-size: .85rem;
      color: var(--muted);
    }

    @media (max-width: 700px) {
      .site-header,
      .site-footer {
        padding: 1.1rem 1.25rem;
        gap: 1rem;
      }

      .site-header {
        flex-wrap: wrap;
      }

      .header-cta {
        display: none;
      }

      nav {
        gap: 1rem;
      }

      .site-footer {
        flex-direction: column;
        align-items: flex-start;
      }
    }
  `
})
export class App {
  private readonly router = inject(Router);

readonly isPlanner = toSignal(
  this.router.events.pipe(
    filter((event): event is NavigationEnd =>
      event instanceof NavigationEnd
    ),
    map(event => event.urlAfterRedirects.startsWith('/planner')),
    startWith(this.router.url.startsWith('/planner'))
  ),
  { initialValue: this.router.url.startsWith('/planner') }
);
}