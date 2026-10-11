import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import ImageKit from 'imagekit';
import * as path from 'path';
import { OFFLINE, dataDir } from '../common/offline';

@Injectable()
export class ImageKitService {
  private imagekit: ImageKit | null = null;

  constructor(private config: ConfigService) {
    if (!OFFLINE) {
      this.imagekit = new ImageKit({
        publicKey: config.getOrThrow('IMAGEKIT_PUBLIC_KEY'),
        privateKey: config.getOrThrow('IMAGEKIT_PRIVATE_KEY'),
        urlEndpoint: config.getOrThrow('IMAGEKIT_URL_ENDPOINT'),
      });
    }
  }

  private uploadsDir(): string {
    const dir = path.join(dataDir(), 'uploads');
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  async upload(file: Express.Multer.File) {
    // Offline .exe: store on local disk, serve via /uploads
    if (OFFLINE) {
      const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      const name = `${Date.now()}-${safe}`;
      fs.writeFileSync(path.join(this.uploadsDir(), name), file.buffer);
      return { url: `/uploads/${name}`, fileId: name };
    }

    const result = await this.imagekit!.upload({
      file: file.buffer.toString('base64'),
      fileName: `${Date.now()}-${file.originalname}`,
      folder: '/sajilokhata/products',
    });

    return {
      url: result.url,
      fileId: result.fileId,
    };
  }

  // DELETE IMAGE
  async deleteFile(fileId: string): Promise<void> {
    if (OFFLINE) {
      try {
        fs.unlinkSync(path.join(this.uploadsDir(), path.basename(fileId)));
      } catch {
        // already gone — ignore
      }
      return;
    }
    await this.imagekit!.deleteFile(fileId);
  }
}
