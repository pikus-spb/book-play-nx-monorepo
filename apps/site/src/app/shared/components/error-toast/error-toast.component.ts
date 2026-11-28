import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import {
  MAT_SNACK_BAR_DATA,
  MatSnackBarRef,
} from '@angular/material/snack-bar';

export interface ErrorToastData {
  message: string;
}

@Component({
  selector: 'error-toast',
  imports: [MatIcon, MatIconButton],
  templateUrl: './error-toast.component.html',
  styleUrl: './error-toast.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorToastComponent {
  protected readonly data = inject<ErrorToastData>(MAT_SNACK_BAR_DATA);
  private readonly snackBarRef = inject(MatSnackBarRef<ErrorToastComponent>);

  protected dismiss(): void {
    this.snackBarRef.dismiss();
  }
}
