import {
    ConflictException,
    Injectable,
    Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, Repository } from 'typeorm';
import { OFFLINE } from '../common/offline';
import { Shop } from '../shops/entities';
import { User } from '../users/entities';
import { LoginDto, RegisterDto } from './dto';
import { AuditLogService } from '../audit-log/audit-log.service';

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        @InjectRepository(User)
        private userRepo: Repository<User>,

        @InjectRepository(Shop)
        private shopRepo: Repository<Shop>,

        private jwtService: JwtService,

        private readonly auditLogService: AuditLogService,

        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) { }
    generateToken(user: User) {
        return this.jwtService.sign({
            sub: user.id,
            shopId: user.shop?.id,
            email: user.email,
            role: user.role,
        });
    }

    // 🟢 REGISTER SHOP + OWNER (atomic in both online + offline modes)
    async register(dto: RegisterDto) {
        const hashedPassword = await bcrypt.hash(dto.password, 10);

        return this.dataSource.transaction(async (m) => {
            const shopRepo = m.getRepository(Shop);
            const userRepo = m.getRepository(User);

            // Offline .exe = one pharmacy per install.
            if (OFFLINE) {
                const existing = await shopRepo.count();
                if (existing > 0) {
                    // 409, not 500: this is a normal "you already did this",
                    // not a server fault. A plain Error surfaced as
                    // "InternalServerError" and the register screen just said
                    // "Registration failed", which gave no clue what to do.
                    throw new ConflictException(
                        'This computer already has a pharmacy registered — please log in instead.',
                    );
                }
            }
            // 1. Create Shop
            const shop = shopRepo.create({
                name: dto.shopName,
                address: dto.shopAddress,
                phone: dto.shopPhone,
            });

            const savedShop = await shopRepo.save(shop);

            // 2. Create User (OWNER)
            const user = userRepo.create({
                email: dto.email,
                name: dto.name,
                password: hashedPassword,
                shop: savedShop,
                role: 'owner',
            });

            const savedUser = await userRepo.save(user);

            return {
                user: {
                    id: savedUser.id,
                    email: savedUser.email,
                    name: savedUser.name,
                    role: savedUser.role,
                },
                shop: {
                    id: savedShop.id,
                    name: savedShop.name,
                },
            };
        });
    }

    // login
    async login(dto: LoginDto) {
        // 1. find user
        const user = await this.userRepo.findOne({
            where: { email: dto.email },
            relations: ['shop'],
        });

        if (!user) {
            throw new Error('Invalid credentials');
        }

        // 2. check password
        const isMatch = await bcrypt.compare(dto.password, user.password);

        if (!isMatch) {
            throw new Error('Invalid credentials');
        }

        const accessToken = this.generateToken(user);

        this.auditLogService.log({
            shopId: user.shop.id,
            userId: user.id,
            userName: user.name,
            userRole: user.role,
            action: 'LOGIN',
            entityType: 'Auth',
            entityId: user.id,
            description: `${user.name} (${user.role}) logged in`,
        }).catch((err) => this.logger.error('Audit log failed', err));

        return {
            access_token: accessToken,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
            },
            shop: {
                id: user.shop.id,
                name: user.shop.name,
            },
        }
    }
}