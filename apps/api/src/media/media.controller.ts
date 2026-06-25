import { Body, Controller, Headers, Post } from '@nestjs/common';
import { UploadMediaDto } from './dto/upload-media.dto';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  upload(@Headers('authorization') authorization?: string, @Body() dto?: UploadMediaDto) {
    return this.mediaService.upload(authorization, dto);
  }
}

