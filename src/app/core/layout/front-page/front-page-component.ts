import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-front-page-component',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './front-page-component.html',
  styleUrl: './front-page-component.scss',
})
export class FrontPageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('videoFondo') video!: ElementRef<HTMLVideoElement>;

  private readonly audio = new Audio('assets/sounds/audio-naturaleza.opus');

  reproduciendo: boolean = false;

  constructor() {
    this.audio.loop = true;
  }

  ngAfterViewInit() {
    this.video.nativeElement.muted = true;
    // Si el navegador bloquea el autoplay, el video espera a que la persona interactúe
    this.video.nativeElement.play().catch(() => undefined);
  }

  // El audio no está en la plantilla: si no se detiene, sigue sonando en el login
  ngOnDestroy() {
    this.audio.pause();
  }

  toggleAudio() {
    if (this.reproduciendo) {
      this.audio.muted = true;
    } else {
      this.audio.muted = false;
      this.audio.play().catch(err => console.error("Error al reproducir:", err));
    }
    this.reproduciendo = !this.reproduciendo;
  }
}
