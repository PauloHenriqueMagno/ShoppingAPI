import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AuthIdentityEntity } from './auth-identity.orm.entity';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Display name. Null until the provider or the user sets one.
  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  // Profile email. Unique when set. It can differ from the Google or Apple email.
  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  email: string | null;

  @OneToMany(() => AuthIdentityEntity, identity => identity.user)
  identities: AuthIdentityEntity[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
