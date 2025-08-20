import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  DeleteDateColumn,
} from 'typeorm';

import { User } from 'src/user/entities/user.entity';
import { Invoice } from 'src/invoices/entities/invoice.entity';

@Entity('clients')
export class Client {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column()
  address: string;

  @Column({ nullable: true })
  cuit: string;

  @Column({ nullable: true })
  taxCondition: string; // Monotributista, Responsable Inscripto, etc.

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  @ManyToOne(() => User, (user) => user.clients)
  user: User;

  @Column()
  userId: number;

  @OneToMany(() => Invoice, (invoice) => invoice.client, {
    onDelete: 'CASCADE',
  })
  invoices: Invoice[];
}
