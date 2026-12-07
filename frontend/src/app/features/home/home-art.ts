import { Component, input } from '@angular/core';

/** Decorative, locally rendered illustrations; these are not editor controls. */
@Component({
  selector: 'app-home-art',
  template: `
    @switch (kind()) {
      @case ('plot') {
        <div class="step-art"><div class="plot"><span>4 m</span><i></i><b>3 m</b></div></div>
      }
      @case ('plant') {
        <div class="step-art plant-art"><div class="plant-ring"><span>✳</span></div>
          <div class="plant-small">✳</div><div class="cursor"></div></div>
      }
      @case ('folder') {
        <div class="step-art"><div class="garden-file">
          <img src="/leaf.svg" width="42" height="42" alt="" /><span>Mein Garten</span><i></i><i></i>
        </div><span class="file-check">✓</span></div>
      }
      @case ('sprout') {
        <div class="idea-drawing"><span class="sun">☼</span>
          <div class="sprout"><i></i><b></b><span></span></div>
          <div class="ground-line"></div><p>Hier wächst etwas Gutes.</p></div>
      }
    }
  `,
  styleUrl: './home-art.css',
  host: { 'aria-hidden': 'true' },
})
export class HomeArt {
  readonly kind = input.required<'plot' | 'plant' | 'folder' | 'sprout'>();
}
