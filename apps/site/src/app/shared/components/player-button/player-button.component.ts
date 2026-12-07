import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatMiniFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { AutoPlayService } from '../../services/auto-play.service';

@Component({
  selector: 'player-button',
  templateUrl: 'player-button.component.html',
  styleUrl: 'player-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatMiniFabButton, MatTooltip, MatIcon, AsyncPipe],
  host: {
    '(document:keydown.space)': 'toggle()',
  },
})
export class PlayerButtonComponent {
  autoPlayService = inject(AutoPlayService);

  public toggle(): void {
    this.autoPlayService.toggle();
  }

  public play(): void {
    this.autoPlayService.start();
  }

  public pause(): void {
    this.autoPlayService.pause();
  }

  public stop(): void {
    this.autoPlayService.stop();
  }
}
