import { User } from "@dairy/dal/entity";
import { AuthDto, PostLoginDto, PostRegisterDto, UserDto, UserRole } from "@dairy/dal/schemas";
import { singleton } from "tsyringe";
import { ApiError } from "../../models/api-models.js";
import UserRepository from "../../repositories/user.repository.js";
import { signAccessToken } from "../../utils/jwt.js";
import { burnPasswordCheck, hashPassword, verifyPassword } from "../../utils/password.js";
import { StatusCodes } from "../../utils/utilities.js";

/** Business logic for accounts: registration, login and the current profile. */
@singleton()
export default class AuthService {
  /**
   * @param userRepository - user data access (injected)
   */
  public constructor(private userRepository: UserRepository) {}

  /**
   * Creates a customer account and signs the user in.
   * @param data - validated registration payload
   * @returns token and user (409 if the email is taken)
   */
  public async register(data: PostRegisterDto): Promise<AuthDto> {
    return AuthService.toAuth(await this.createAccount(data, UserRole.CUSTOMER));
  }

  /**
   * Creates an account with the given role. Registration always uses `CUSTOMER`;
   * the seed script uses this to create the first admin.
   * @param data - validated account payload
   * @param role - role to assign
   * @returns created user
   */
  public async createAccount({ name, email, password }: PostRegisterDto, role: UserRole): Promise<User> {
    if (await this.findByEmail(email)) {
      throw new ApiError("An account with this email already exists", StatusCodes.CONFLICT);
    }
    return this.userRepository.create({ name, email, passwordHash: await hashPassword(password), role });
  }

  /**
   * Checks credentials and signs the user in. Unknown email and wrong password give the same
   * error, and cost the same time, so callers cannot tell which emails are registered.
   * @param data - validated login payload
   * @returns token and user
   */
  public async login({ email, password }: PostLoginDto): Promise<AuthDto> {
    const user = await this.userRepository.findByEmailWithPassword(email);
    if (!user) await burnPasswordCheck(password);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new ApiError("Invalid email or password", StatusCodes.UNAUTHORIZED);
    }
    return AuthService.toAuth(user);
  }

  /**
   * Loads the signed-in user's profile.
   * @param userId - id from the verified token
   * @returns user (401 if the account no longer exists)
   */
  public async getProfile(userId: string): Promise<UserDto> {
    const user = await this.userRepository.getOneBy({ id: userId });
    if (!user) throw new ApiError("Account no longer exists", StatusCodes.UNAUTHORIZED);
    return user.toDto();
  }

  /**
   * Finds an account by email.
   * @param email - normalised email
   * @returns user or null
   */
  public async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.getOneBy({ email });
  }

  /**
   * Issues a token for the user and pairs it with the public profile.
   * @param user - authenticated account
   * @returns auth payload
   */
  private static async toAuth(user: User): Promise<AuthDto> {
    return { token: await signAccessToken(user), user: user.toDto() };
  }
}
