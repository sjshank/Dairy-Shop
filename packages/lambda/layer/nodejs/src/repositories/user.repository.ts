import { DairyORM } from "@dairy/dal";
import { User } from "@dairy/dal/entity";
import { singleton } from "tsyringe";
import StandardRepository from "./base/standard.repository.js";

/** Data access for `Users`. */
@singleton()
export default class UserRepository extends StandardRepository<User> {
  /**
   * @param dataSource - shared ORM (injected by tsyringe)
   */
  public constructor(dataSource: DairyORM) {
    super(dataSource.getRepository(User));
  }

  /**
   * Finds an account by email including its password hash (hidden from normal selects).
   * @param email - normalised (lower-case) email
   * @returns user with `passwordHash`, or null
   */
  public async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repository
      .createQueryBuilder("u")
      .addSelect("u.passwordHash")
      .where("u.email = :email", { email })
      .getOne();
  }
}
