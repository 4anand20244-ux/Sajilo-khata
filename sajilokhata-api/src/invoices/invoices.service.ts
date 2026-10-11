import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { InjectRepository } from "@nestjs/typeorm";

import { Repository } from "typeorm";

import PDFDocument from "pdfkit";

import type { Response } from "express";

import { Sale } from "../sales/entities";

@Injectable()
export class InvoicesService {
  constructor(
    @InjectRepository(Sale)
    private saleRepo: Repository<Sale>,
  ) { }

  // =====================================
  // THERMAL RECEIPT (pharmacy bills print thermal only)
  // =====================================
  async thermalReceipt(
    saleId: number,
    shopId: number,
    res: Response,
  ) {
    const sale = await this.saleRepo.findOne({
      where: {
        id: saleId,

        shop: {
          id: shopId,
        },
      },

      relations: {
        shop: true,
        customer: true,
        prescription: true,
        items: {
          product: true,
        },
      },
    });

    if (!sale) {
      throw new NotFoundException(
        "Sale not found",
      );
    }

    const shop: any = sale.shop ?? {};
    // Paper width: 80mm ≈ 226pt, 58mm ≈ 165pt (minus margins)
    const narrow = shop.receiptWidth === '58mm';
    const pageWidth = narrow ? 165 : 226;
    const fHead = narrow ? 11 : 14;
    const fBody = narrow ? 8 : 9;
    const fSmall = narrow ? 7 : 8;
    const rule = narrow ? "--------------------" : "------------------------------";

    const doc = new PDFDocument({
      size: [pageWidth, 600],
      margin: 8,
    });

    res.setHeader(
      "Content-Type",
      "application/pdf",
    );

    doc.pipe(res);

    // =====================================
    // HEADER
    // =====================================

    doc
      .fontSize(fHead)
      .text(
        sale.shop.name || "PHARMACY",
        {
          align: "center",
        },
      );

    doc.fontSize(fSmall);
    if (shop.ddaRegNo) doc.text(`DDA: ${shop.ddaRegNo}`, { align: 'center' });
    if (shop.pharmacistName) doc.text(`Ph: ${shop.pharmacistName}`, { align: 'center' });

    doc.text(rule);

    doc.fontSize(fBody);

    doc.text(
      `Invoice: ${sale.invoiceNumber}`,
    );

    doc.text(
      sale.createdAt.toLocaleString(),
    );

    const rx: any = (sale as any).prescription;
    if (sale.customer) doc.text(`Patient: ${sale.customer.name}`);
    if (rx?.doctorName) doc.text(`Doctor: ${rx.doctorName}`);

    doc.text(rule);

    // =====================================
    // ITEMS
    // =====================================

    for (const item of sale.items) {
      doc.text(item.product.name);
      const it: any = item;
      if (it.batchNo) doc.text(`Batch ${it.batchNo}${it.expiryDate ? ` Exp ${it.expiryDate}` : ''}`);

      doc.text(
        `${item.quantity} x ${item.unitPrice} = ${item.subtotal}`,
      );

      doc.moveDown(0.5);
    }

    doc.text(rule);

    // =====================================
    // TOTAL
    // =====================================

    doc.text(
      `TOTAL: Rs. ${sale.totalAmount}`,
      {
        align: "right",
      },
    );

    doc.text(
      `PAID: Rs. ${sale.paidAmount}`,
      {
        align: "right",
      },
    );

    doc.text(
      `DUE: Rs. ${sale.dueAmount}`,
      {
        align: "right",
      },
    );

    doc.moveDown();

    doc.text(
      "Thank You!",
      {
        align: "center",
      },
    );

    doc.end();
  }
}