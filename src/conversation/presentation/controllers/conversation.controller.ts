import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ZodResponse } from 'nestjs-zod';
import { ConversationService } from '@/conversation/application/conversation.service';
import { CreateConversationInputDto, CreateConversationOutputDto } from '../dto/create-conversation.dto';
import { AddUserToConversationInputDto, AddUserToConversationOutputDto } from '../dto/add-user-to-conversation.dto';
import { GetConversationOutputDto } from '../dto/get-conversation.dto';
import { ListConversationsOutputDto } from '../dto/list-conversations.dto';
import { UserAuthenticatedGuard } from '@/shared/guards/local-authentication.guard';
import { AuthUser } from '@/shared/decorators/auth-user.decorator';
import type { UserDTO } from '@/authentication/application/authentication.service';
import { ConversationType } from '@/conversation/domain/conversation';

@Controller('conversations')
@UseGuards(UserAuthenticatedGuard)
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  @Post()
  @ZodResponse({ type: CreateConversationOutputDto })
  async createConversation(
    @Body() createConversationDto: CreateConversationInputDto,
    @AuthUser() user: UserDTO,
  ) {
    return await this.conversationService.createConversation({
      name: createConversationDto.name,
      type: createConversationDto.type as ConversationType,
      owner: user.id,
      participants: createConversationDto.participants,
    });
  }

  @Get()
  @ZodResponse({ type: ListConversationsOutputDto })
  async listConversations(@AuthUser() user: UserDTO) {
    const conversations = await this.conversationService.listConversations(user.id);
    return { conversations };
  }

  @Get(':id')
  @ZodResponse({ type: GetConversationOutputDto })
  async getConversation(@Param('id') id: string, @AuthUser() user: UserDTO) {
    return await this.conversationService.getConversation({
      conversationId: id,
      userId: user.id,
    });
  }

  @Post(':id/participants')
  @ZodResponse({ type: AddUserToConversationOutputDto })
  async addUserToConversation(
    @Param('id') id: string,
    @Body() addUserDto: AddUserToConversationInputDto,
    @AuthUser() user: UserDTO,
  ) {
    return await this.conversationService.addUserToConversation({
      conversationId: id,
      userId: addUserDto.userId,
      requestingUserId: user.id,
    });
  }

  @Delete(':id/participants')
  async leaveConversation(@Param('id') id: string, @AuthUser() user: UserDTO) {
    await this.conversationService.leaveConversation({
      conversationId: id,
      userId: user.id,
    });
    return { message: 'Successfully left the conversation' };
  }

  @Delete(':id')
  async deleteConversation(@Param('id') id: string, @AuthUser() user: UserDTO) {
    await this.conversationService.deleteConversation({
      conversationId: id,
      userId: user.id,
    });
    return { message: 'Conversation deleted successfully' };
  }
}
