import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBookDto {
  @ApiProperty({ example: 'Jinoyat va jazo' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Dostoyevsky' })
  @IsString()
  author: string;

  @ApiProperty({ example: '978-5-389-00477-2' })
  @IsString()
  isbn: string;

  @ApiProperty({ example: 1866 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  publishedYear: number;

  @ApiProperty({ example: 5 })
  @IsInt()
  @Min(0)
  @Type(() => Number)
  availableCopies: number;

  @ApiPropertyOptional({ example: 'https://example.com/cover.jpg' })
  @IsOptional()
  @IsString()
  coverImage?: string;
}
