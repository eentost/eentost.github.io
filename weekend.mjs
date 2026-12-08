import {kstDay} from './core.mjs';
const status=document.getElementById('weekend-status');
if(status&&kstDay()>'2026-12-13')status.textContent='지난 주말판입니다. 다음 안내는 공식 일정 확인 후 이곳에 올라옵니다.';
