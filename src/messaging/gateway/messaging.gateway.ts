import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, Injectable } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import { SessionConfigService } from '@/shared/session-config.service';
import { IncomingMessage } from 'node:http';
import session from 'express-session';

interface AuthenticatedSocket extends Socket {
  request: IncomingMessage & {
    session?: session.Session & { passport?: { user?: string } };
    sessionID?: string;
  };
}

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class MessagingGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(MessagingGateway.name);
  private readonly userSockets = new Map<string, Set<string>>();

  constructor(private readonly sessionConfigService: SessionConfigService) {}

  async afterInit(server: Server) {
    await this.sessionConfigService.ensureInitialized();
    const wrap = (middleware: any) => (socket: Socket, next: any) => {
      if (socket.handshake.headers.cookie && !socket.request.headers.cookie) {
        socket.request.headers.cookie = socket.handshake.headers.cookie;
      }
      middleware(socket.request, {}, next);
    };
    server.use(wrap(cookieParser()));
    server.use(wrap(this.sessionConfigService.getSessionMiddleware()));
    server.use(wrap(passport.initialize()));
    server.use(wrap(passport.session()));
  }

  async handleConnection(client: AuthenticatedSocket) {
    const userId = this.getUserIdFromSocket(client);
    if (!userId) {
      this.logger.warn(`Unauthorized connection attempt from ${client.id}`);
      client.disconnect();
      return;
    }
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId)!.add(client.id);
    this.logger.log(`User ${userId} connected with socket ${client.id}`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const userId = this.getUserIdFromSocket(client);
    if (userId) {
      const userSocketSet = this.userSockets.get(userId);
      if (userSocketSet) {
        userSocketSet.delete(client.id);
        if (userSocketSet.size === 0) {
          this.userSockets.delete(userId);
        }
      }
    }
    this.logger.log(`Socket ${client.id} disconnected`);
  }

  emitToUser(userId: string, event: string, data: any) {
    const userSocketSet = this.userSockets.get(userId);
    if (!userSocketSet || userSocketSet.size === 0) {
      this.logger.debug(`User ${userId} has no active connections, skipping emit`);
      return;
    }
    for (const socketId of userSocketSet) {
      this.server.to(socketId).emit(event, data);
    }
    this.logger.debug(`Emitted ${event} to user ${userId} (${userSocketSet.size} socket(s))`);
  }

  emitToUsers(userIds: string[], event: string, data: any) {
    for (const userId of userIds) {
      this.emitToUser(userId, event, data);
    }
  }

  private getUserIdFromSocket(client: AuthenticatedSocket): string | null {
    const session = client.request.session;
    if (!session || !session.passport || !session.passport.user) {
      return null;
    }
    return session.passport.user;
  }
}
