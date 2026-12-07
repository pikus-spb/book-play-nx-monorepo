import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MyBooksService } from '../../../../shared/services/my-books.service';

@Component({
  selector: 'my-books',
  imports: [RouterLink, DatePipe],
  templateUrl: './my-books.component.html',
  styleUrls: ['./my-books.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyBooksComponent {
  private myBooksService = inject(MyBooksService);
  protected readonly books = this.myBooksService.getBooks();
}
