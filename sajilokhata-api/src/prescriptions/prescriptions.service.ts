import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../customers/entities';
import { ImageKitService } from '../imagekit/imagekit.service';
import { Shop } from '../shops/entities';
import { CreatePrescriptionDto } from './dto';
import { Prescription } from './entities';
import { paginateQuery, resolvePage } from '../common/pagination';

@Injectable()
export class PrescriptionsService {
  constructor(
    @InjectRepository(Prescription)
    private rxRepo: Repository<Prescription>,
    @InjectRepository(Customer)
    private customerRepo: Repository<Customer>,
    private imageKitService: ImageKitService,
  ) {}

  async create(dto: CreatePrescriptionDto, shopId: number, file?: Express.Multer.File) {
    let customer: Customer | null = null;
    if (dto.customerId) {
      customer = await this.customerRepo.findOne({
        where: { id: dto.customerId, shop: { id: shopId } },
      });
      if (!customer) throw new NotFoundException('Patient not found for this shop');
    }

    let imageData: { url?: string; fileId?: string } = {};
    if (file) imageData = await this.imageKitService.upload(file);

    const rx = this.rxRepo.create({
      ...dto,
      shop: { id: shopId } as Shop,
      customer: customer ? ({ id: customer.id } as Customer) : null,
      imageUrl: imageData.url,
      imageFileId: imageData.fileId,
      status: 'active',
    } as any);
    return this.rxRepo.save(rx);
  }

  findAll(
    shopId: number,
    opts: {
      customerId?: number;
      status?: string;
      page?: unknown;
      limit?: unknown;
    } = {},
  ) {
    const resolved = resolvePage(opts.page, opts.limit);

    const qb = this.rxRepo
      .createQueryBuilder('rx')
      .leftJoinAndSelect('rx.customer', 'customer')
      .where('rx.shop_id = :shopId', { shopId })
      .orderBy('rx.createdAt', 'DESC');
    if (opts.customerId) qb.andWhere('rx.customer_id = :customerId', { customerId: opts.customerId });
    if (opts.status) qb.andWhere('rx.status = :status', { status: opts.status });

    return paginateQuery(qb, resolved);
  }

  /**
   * Active, non-expired prescriptions — valid choices at POS.
   *
   * Deliberately NOT paginated: it feeds the prescription picker in billing,
   * where the result is already bounded by one patient. `findAll` (the list
   * page) is the paginated one.
   */
  async findValid(shopId: number, customerId?: number) {
    const qb = this.rxRepo
      .createQueryBuilder('rx')
      .leftJoinAndSelect('rx.customer', 'customer')
      .where('rx.shop_id = :shopId', { shopId })
      .andWhere('rx.status = :status', { status: 'active' })
      .orderBy('rx.created_at', 'DESC');

    if (customerId) qb.andWhere('rx.customer_id = :customerId', { customerId });

    const all = await qb.getMany();
    const today = new Date().toISOString().split('T')[0];
    return all.filter((rx) => !rx.validTill || rx.validTill >= today);
  }

  async findOne(id: number, shopId: number) {
    const rx = await this.rxRepo.findOne({
      where: { id, shop: { id: shopId } },
      relations: { customer: true },
    });
    if (!rx) throw new NotFoundException('Prescription not found');
    return rx;
  }

  async setStatus(id: number, shopId: number, status: string) {
    const rx = await this.findOne(id, shopId);
    if (!['active', 'expired', 'archived'].includes(status)) {
      throw new NotFoundException('Invalid status');
    }
    rx.status = status;
    return this.rxRepo.save(rx);
  }

  async remove(id: number, shopId: number) {
    const rx = await this.findOne(id, shopId);
    if (rx.imageFileId) {
      await this.imageKitService.deleteFile(rx.imageFileId).catch(() => null);
    }
    return this.rxRepo.remove(rx);
  }
}
