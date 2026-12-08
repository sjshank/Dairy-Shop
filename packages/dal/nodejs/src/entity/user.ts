import { BaseEntity, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { UserRole } from "../schemas/enums.js";
import type { UserDto } from "../schemas/auth.js";

/** A registered account. Emails are stored lower-cased and are unique. */
@Entity({ name: "Users" })
export class User extends BaseEntity {
  @PrimaryGeneratedColumn("uuid", { name: "Id" })
  public id: string;

  @Column({ name: "Email", type: "varchar", length: 254, unique: true })
  public email: string;

  @Column({ name: "Name", type: "varchar", length: 120 })
  public name: string;

  // Excluded from normal selects so the hash can never leak into a response by accident.
  @Column({ name: "PasswordHash", type: "varchar", length: 255, select: false })
  public passwordHash: string;

  @Column({ name: "Role", type: "enum", enum: UserRole, enumName: "user_role_enum", default: UserRole.CUSTOMER })
  public role: UserRole;

  @CreateDateColumn({ name: "CreatedAt", type: "timestamptz" })
  public createdAt: Date;

  @UpdateDateColumn({ name: "UpdatedAt", type: "timestamptz" })
  public updatedAt: Date;

  /**
   * Maps the entity to its API representation (never includes the password hash).
   * @returns user DTO
   */
  public toDto(): UserDto {
    return { id: this.id, email: this.email, name: this.name, role: this.role };
  }
}
