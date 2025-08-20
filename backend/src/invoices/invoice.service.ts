import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice, InvoiceType } from './entities/invoice.entity';
import { InvoiceItem } from './entities/invoice-item.entity';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';

@Injectable()
export class InvoiceService {
  constructor(
    @InjectRepository(Invoice)
    private invoicesRepository: Repository<Invoice>,
    @InjectRepository(InvoiceItem)
    private invoiceItemsRepository: Repository<InvoiceItem>,
  ) {}

  async create(
    createInvoiceDto: CreateInvoiceDto,
    userId: number,
  ): Promise<Invoice> {
    // Generar número de factura
    const count = await this.invoicesRepository.count({
      where: { userId, type: createInvoiceDto.type },
    });
    const prefix =
      createInvoiceDto.type === InvoiceType.INVOICE ? 'INV' : 'PRE';
    const number = `${prefix}-${String(count + 1).padStart(4, '0')}`;

    // Calcular totales
    const subtotal = createInvoiceDto.items.reduce((sum, item) => {
      const itemTotal = Number(item.quantity) * Number(item.unitPrice);
      return sum + itemTotal;
    }, 0);

    const taxAmount = Number(
      (subtotal * (createInvoiceDto.taxRate! / 100)).toFixed(2),
    );
    const total = Number((subtotal + taxAmount).toFixed(2));

    // Crear factura
    const invoice = this.invoicesRepository.create({
      ...createInvoiceDto,
      items: createInvoiceDto.items.map((item) => ({
        ...item,
        total: Number((item.quantity * item.unitPrice).toFixed(2)),
      })),
      number,
      userId,
      subtotal,
      taxAmount,
      total,
    });

    const savedInvoice = await this.invoicesRepository.save(invoice);

    // Crear items
    const items = createInvoiceDto.items.map((itemDto) => {
      const itemTotal = Number(itemDto.quantity) * Number(itemDto.unitPrice);
      return this.invoiceItemsRepository.create({
        description: itemDto.description,
        quantity: Number(itemDto.quantity),
        unitPrice: Number(itemDto.unitPrice),
        total: Number(itemTotal.toFixed(2)),
        invoiceId: savedInvoice.id,
      });
    });

    await this.invoiceItemsRepository.save(items);

    // Retornar con items
    return this.findOne(savedInvoice.id, userId);
  }

  async findAll(userId: number): Promise<Invoice[]> {
    return this.invoicesRepository.find({
      where: { userId },
      relations: ['client', 'items'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number): Promise<Invoice> {
    const invoice = await this.invoicesRepository.findOne({
      where: { id, userId },
      relations: ['client', 'items'],
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  async update(
    id: number,
    updateInvoiceDto: UpdateInvoiceDto,
    userId: number,
  ): Promise<Invoice> {
    const invoice = await this.findOne(id, userId);

    // Si se actualizan los items, recalcular totales
    if (updateInvoiceDto.items) {
      // Eliminar items existentes
      await this.invoiceItemsRepository.delete({ invoiceId: id });

      // Calcular nuevos totales
      const subtotal = updateInvoiceDto.items.reduce((sum, item) => {
        const itemTotal = Number(item.quantity) * Number(item.unitPrice);
        return sum + itemTotal;
      }, 0);

      const taxRate = updateInvoiceDto.taxRate || invoice.taxRate;
      const taxAmount = Number((subtotal * (Number(taxRate) / 100)).toFixed(2));
      const total = Number((subtotal + taxAmount).toFixed(2));

      // Crear nuevos items
      const items = updateInvoiceDto.items.map((itemDto) => {
        const itemTotal = Number(itemDto.quantity) * Number(itemDto.unitPrice);
        return this.invoiceItemsRepository.create({
          description: itemDto.description,
          quantity: Number(itemDto.quantity),
          unitPrice: Number(itemDto.unitPrice),
          total: Number(itemTotal.toFixed(2)),
          invoiceId: id,
        });
      });

      await this.invoiceItemsRepository.save(items);

      const updatedInvoice = this.invoicesRepository.create({
        ...invoice,
        ...updateInvoiceDto,
        items,
        subtotal,
        taxAmount,
        total,
      });

      await this.invoicesRepository.save(updatedInvoice);
      return this.findOne(id, userId);
    } else {
      Object.assign(invoice, updateInvoiceDto);
    }

    await this.invoicesRepository.save(invoice);
    return this.findOne(id, userId);
  }

  async remove(id: number, userId: number): Promise<void> {
    const invoice = await this.findOne(id, userId);
    await this.invoicesRepository.remove(invoice);
  }

  async getDashboardStats(userId: number) {
    const [totalInvoices, totalAmount, recentInvoices] = await Promise.all([
      this.invoicesRepository.count({ where: { userId } }),
      this.invoicesRepository
        .createQueryBuilder('invoice')
        .select('SUM(invoice.total)', 'total')
        .where('invoice.userId = :userId', { userId })
        .getRawOne(),
      this.invoicesRepository.find({
        where: { userId },
        relations: ['client'],
        order: { createdAt: 'DESC' },
        take: 5,
      }),
    ]);

    return {
      totalInvoices,
      totalAmount: parseFloat(totalAmount.total) || 0,
      recentInvoices,
    };
  }
}
