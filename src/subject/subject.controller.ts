import { Controller, Get } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Public } from "@/auth/decorators/public.decorator.js";
import { READ_THROTTLE } from "@/common/read-throttle.js";
import { SubjectService } from "@/subject/subject.service.js";

@Public()
@Throttle(READ_THROTTLE)
@Controller("subject")
export class SubjectController {
  constructor(private readonly subjectService: SubjectService) {}

  @Get("/")
  get() {
    return this.subjectService.findAll();
  }
}
