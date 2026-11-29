import { Module } from '@nestjs/common';
import { config } from '../config.js';
import { TestChecklistController } from './test-checklist.controller.js';
import { TEST_CHECKLIST_PATH, TestChecklistService } from './test-checklist.service.js';

@Module({
  controllers: [TestChecklistController],
  providers: [TestChecklistService, { provide: TEST_CHECKLIST_PATH, useValue: config.testChecklistPath }],
})
export class TestChecklistModule {}
