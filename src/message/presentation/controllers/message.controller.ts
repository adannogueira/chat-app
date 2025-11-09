import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ZodResponse } from 'nestjs-zod';
import { MessageService } from '@/message/application/message.service';
import { SendMessageInputDto, SendMessageOutputDto } from '../dto/send-message.dto';
import { EditMessageInputDto, EditMessageOutputDto } from '../dto/edit-message.dto';
import { ListMessagesInputDto, ListMessagesOutputDto } from '../dto/list-messages.dto';
import { ListRepliesOutputDto } from '../dto/list-replies.dto';
import { UserAuthenticatedGuard } from '@/shared/guards/local-authentication.guard';
import { AuthUser } from '@/shared/decorators/auth-user.decorator';
import type { UserDTO } from '@/authentication/application/authentication.service';

@Controller('messages')
@UseGuards(UserAuthenticatedGuard)
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  @Post()
  @ZodResponse({ type: SendMessageOutputDto })
  async sendMessage(
    @Body() sendMessageDto: SendMessageInputDto,
    @AuthUser() user: UserDTO,
  ) {
    return await this.messageService.sendMessage({
      content: sendMessageDto.content,
      authorId: user.id,
      conversationId: sendMessageDto.conversationId,
      parentId: sendMessageDto.parentId,
    });
  }

  @Get('conversation/:conversationId')
  @ZodResponse({ type: ListMessagesOutputDto })
  async listMessages(
    @Param('conversationId') conversationId: string,
    @Query() query: ListMessagesInputDto,
    @AuthUser() user: UserDTO,
  ) {
    return await this.messageService.listMessages({
      conversationId,
      userId: user.id,
      limit: query.limit,
      before: query.before,
      after: query.after,
    });
  }

  @Get(':id/replies')
  @ZodResponse({ type: ListRepliesOutputDto })
  async listReplies(
    @Param('id') id: string,
    @AuthUser() user: UserDTO,
  ) {
    const replies = await this.messageService.listReplies({
      messageId: id,
      userId: user.id,
    });
    return { replies };
  }

  @Put(':id')
  @ZodResponse({ type: EditMessageOutputDto })
  async editMessage(
    @Param('id') id: string,
    @Body() editMessageDto: EditMessageInputDto,
    @AuthUser() user: UserDTO,
  ) {
    return await this.messageService.editMessage({
      messageId: id,
      content: editMessageDto.content,
      userId: user.id,
    });
  }

  @Delete(':id')
  async deleteMessage(
    @Param('id') id: string,
    @AuthUser() user: UserDTO,
  ) {
    await this.messageService.deleteMessage({
      messageId: id,
      userId: user.id,
    });
    return { message: 'Message deleted successfully' };
  }
}
