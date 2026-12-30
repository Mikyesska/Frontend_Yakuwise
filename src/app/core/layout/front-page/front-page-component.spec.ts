import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FrontPageComponent } from './front-page-component';

describe('FrontPageComponent', () => {
  const audio = { loop: false, muted: false, play: vi.fn(() => Promise.resolve()), pause: vi.fn() };

  beforeEach(() => {
    vi.stubGlobal('Audio', function () { return audio; });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    TestBed.configureTestingModule({ imports: [FrontPageComponent], providers: [provideRouter([])] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('detiene el sonido al salir de la portada', () => {
    const fixture = TestBed.createComponent(FrontPageComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.btn-audio').click();
    expect(audio.play).toHaveBeenCalledOnce();
    expect(audio.pause).not.toHaveBeenCalled();

    fixture.destroy();
    expect(audio.pause).toHaveBeenCalledOnce();
  });
});
