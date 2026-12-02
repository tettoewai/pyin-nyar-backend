import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";

@Injectable()
export class EmailService {
  private resend: Resend | null;
  private readonly logger = new Logger(EmailService.name);

  readonly from: string = "PyinNyar <noreply@tettoewai.com>";

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>("RESEND_API_KEY");
    const isProduction =
      this.configService.get<string>("NODE_ENV") === "production";

    if (apiKey) {
      this.resend = new Resend(apiKey);
    } else if (isProduction) {
      throw new Error(
        "EmailService: RESEND_API_KEY is required in production but was not set",
      );
    } else {
      this.logger.warn(
        "RESEND_API_KEY not set — using console email transport",
      );
      this.resend = null;
    }
  }

  async sendEmail(
    to: string,
    subject: string,
    html: string,
    text?: string,
    from: string = this.from,
  ) {
    if (!this.resend) {
      this.logger.log(
        `[DEV EMAIL] To: ${to} | Subject: ${subject}\n${text ?? html}`,
      );
      return { id: "dev-fallback" };
    }
    try {
      const { data, error } = await this.resend.emails.send({
        from,
        to,
        subject,
        html,
        text,
      });
      if (error) {
        throw new InternalServerErrorException(
          `Failed to send email: ${error.message}`,
        );
      }

      return data;
    } catch (error: any) {
      throw new InternalServerErrorException(
        error.message || "Failed to send email",
      );
    }
  }
}
