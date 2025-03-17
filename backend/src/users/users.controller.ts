import {Body, Controller, Get, Post} from '@nestjs/common';
import { UsersService } from './users.service';
import {CreateUserDto, LoginUserDto} from "./users.dto";

@Controller('auth')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('/')
  async getAll(){
    return this.usersService.getAll()
  }

  @Post('/register')
  async create(@Body() dto: CreateUserDto){
    return this.usersService.create(dto)
  }

  @Post('/login')
  async login(@Body() dto: LoginUserDto){
    return this.usersService.login(dto)
  }

}
