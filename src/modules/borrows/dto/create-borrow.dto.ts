import { IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBorrowDto {
  @IsInt()
  @Type(() => Number)
  bookId: number;
}
