import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DbService } from './database';

export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly db: DbService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const token = req.cookies?.getcyb_session;
    if (!token) throw new UnauthorizedException('Sign in required');
    const session = await this.db.session.findUnique({ where: { tokenHash: tokenHash(token) }, include: { user: true } });
    if (!session || session.expiresAt <= new Date()) throw new UnauthorizedException('Session expired');
    if (!session.user.emailVerifiedAt) throw new UnauthorizedException('Email confirmation required');
    req.user = session.user;
    req.sessionToken = token;
    return true;
  }
}

@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context:ExecutionContext){
    const req=context.switchToHttp().getRequest();
    if(['GET','HEAD','OPTIONS'].includes(req.method))return true;
    const origin=req.headers.origin as string|undefined;
    const allowed=(process.env.FRONTEND_ORIGIN||'http://localhost:5173').split(',').map((x:string)=>{try{return new URL(x.trim()).origin;}catch{return '';}}).filter(Boolean);
    let previewAllowed=false;
    if(origin&&process.env.SITE_NAME){try{const host=new URL(origin).hostname,siteHost=`${process.env.SITE_NAME}.netlify.app`;previewAllowed=host===siteHost||host.endsWith(`--${siteHost}`);}catch{}}
    if(origin&&!allowed.includes(origin)&&!previewAllowed)throw new ForbiddenException('Request origin is not allowed');
    if(process.env.NODE_ENV==='production'&&req.cookies?.getcyb_session&&!origin)throw new ForbiddenException('Origin header required');
    return true;
  }
}
