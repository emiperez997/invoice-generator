import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './entities/client.entity';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private clientsRepository: Repository<Client>,
  ) {}

  async create(
    createClientDto: CreateClientDto,
    userId: number,
  ): Promise<Client> {
    const client = this.clientsRepository.create({
      ...createClientDto,
      userId,
    });

    return this.clientsRepository.save(client);
  }

  async findAll(userId: number): Promise<Client[]> {
    return this.clientsRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, userId: number): Promise<Client> {
    const client = await this.clientsRepository.findOne({
      where: { id, userId },
    });

    if (!client) {
      throw new NotFoundException('Client not found');
    }

    return client;
  }

  async update(
    id: number,
    updateClientDto: UpdateClientDto,
    userId: number,
  ): Promise<Client> {
    const client = await this.findOne(id, userId);

    Object.assign(client, updateClientDto);
    return this.clientsRepository.save(client);
  }

  async remove(id: number, userId: number): Promise<void> {
    const client = await this.findOne(id, userId);
    await this.clientsRepository.softDelete(client.id);
  }
}
