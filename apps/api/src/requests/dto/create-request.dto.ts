import { IsInt, IsString, Max, Min, MinLength } from 'class-validator';

export class CreateRequestDto {
  @IsString()
  providingCompanyId!: string;

  @IsString()
  providingSectorId!: string;

  @IsString()
  requestingCompanyId!: string;

  @IsString()
  requestingSectorId!: string;

  @IsInt()
  @Min(2020)
  @Max(2100)
  year!: number;

  @IsInt()
  @Min(1)
  @Max(12)
  month!: number;

  @IsString()
  @MinLength(3)
  description!: string;
}
