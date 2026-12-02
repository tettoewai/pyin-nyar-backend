import { Controller, Get, Param } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Public } from "@/auth/decorators/public.decorator.js";
import { READ_THROTTLE } from "@/common/read-throttle.js";
import { LessonService } from "@/subject/lesson.service.js";

@Public()
@Throttle(READ_THROTTLE)
@Controller()
export class LessonController {
  constructor(private readonly lessonService: LessonService) {}

  @Get("chapter/:chapterId/lesson")
  findByChapter(@Param("chapterId") chapterId: string) {
    return this.lessonService.findByChapter(chapterId);
  }

  @Get("lesson/:id")
  findOne(@Param("id") id: string) {
    return this.lessonService.findOne(id);
  }
}
