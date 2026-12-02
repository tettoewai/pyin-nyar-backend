import { Controller, Get, Param } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Public } from "@/auth/decorators/public.decorator.js";
import { READ_THROTTLE } from "@/common/read-throttle.js";
import { ChapterService } from "@/subject/chapter.service.js";

@Public()
@Throttle(READ_THROTTLE)
@Controller()
export class ChapterController {
  constructor(private readonly chapterService: ChapterService) {}

  @Get("subject/:subjectId/chapter")
  findBySubject(@Param("subjectId") subjectId: string) {
    return this.chapterService.findBySubject(subjectId);
  }

  @Get("chapter/:id")
  findOne(@Param("id") id: string) {
    return this.chapterService.findOne(id);
  }
}
