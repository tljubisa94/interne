import { IsNumber, Min } from 'class-validator';

export class ProposeDto {
  @IsNumber()
  @Min(0)
  amount!: number;
}
