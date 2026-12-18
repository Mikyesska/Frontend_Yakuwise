import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';

/** Segundos hasta que la gota toca el suelo; debe coincidir con la animación "caer" del SCSS. */
const IMPACTO_S = 0.85;
const SIN_MOVIMIENTO = '(prefers-reduced-motion: reduce)';

/**
 * Logo de yakuwise con entrada animada: cae una gota con sonido, se desarma
 * en gotitas y estas se recomponen formando el logo.
 */
@Component({
  selector: 'app-logo-animado',
  templateUrl: './logo-animado.component.html',
  styleUrl: './logo-animado.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoAnimadoComponent {
  /** Ángulos (grados) hacia donde salta cada gotita al desarmarse la gota. */
  readonly gotitas = [-160, -125, -95, -60, -25, 10, 170, 200].map((angulo, i) => {
    const rad = (angulo * Math.PI) / 180;
    const alcance = 34 + (i % 3) * 8;
    return { x: Math.round(Math.cos(rad) * alcance), y: Math.round(Math.sin(rad) * alcance), escala: 0.7 + (i % 3) * 0.2 };
  });

  constructor() {
    if (typeof window === 'undefined' || window.matchMedia?.(SIN_MOVIMIENTO).matches) return;
    const contexto = this.sonarGota();
    inject(DestroyRef).onDestroy(() => contexto?.close().catch(() => undefined));
  }

  /**
   * Sintetiza el «plop» de la gota (sin archivos de audio). El navegador solo
   * lo deja sonar si la persona ya interactuó con la página, como al hacer clic en
   * «Ingresar»; si no, la animación sigue en silencio.
   */
  private sonarGota(): AudioContext | null {
    const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Contexto) return null;
    const contexto = new Contexto();
    contexto.resume().catch(() => undefined);
    const inicio = contexto.currentTime + IMPACTO_S;
    this.plop(contexto, inicio, 300, 1100, 0.35);
    // Gotitas que rebotan al desarmarse
    this.plop(contexto, inicio + 0.32, 700, 1700, 0.08);
    this.plop(contexto, inicio + 0.45, 850, 2000, 0.05);
    return contexto;
  }

  private plop(contexto: AudioContext, t: number, desde: number, hasta: number, volumen: number): void {
    const oscilador = contexto.createOscillator();
    const ganancia = contexto.createGain();
    oscilador.type = 'sine';
    oscilador.frequency.setValueAtTime(desde, t);
    oscilador.frequency.exponentialRampToValueAtTime(hasta, t + 0.08);
    ganancia.gain.setValueAtTime(0.0001, t);
    ganancia.gain.exponentialRampToValueAtTime(volumen, t + 0.01);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    oscilador.connect(ganancia).connect(contexto.destination);
    oscilador.start(t);
    oscilador.stop(t + 0.25);
  }
}
