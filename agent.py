"""JP Nest Hub 윈도우 에이전트. 외부 포트를 열지 않고 HTTPS로 명령을 가져옵니다."""
import argparse
import hashlib
import ipaddress
import json
import logging
import os
from pathlib import Path
import subprocess
import sys
import time
from urllib.parse import urlsplit
import requests

NETWORKS = [ipaddress.ip_network(n) for n in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')]

def validate_command(command, allowed_ips):
    p = command['payload']
    ip = str(ipaddress.IPv4Address(p['ip']))
    if ip not in allowed_ips or not any(ipaddress.ip_address(ip) in n for n in NETWORKS):
        raise ValueError('허용 목록에 없는 기기입니다.')
    action = command['action']
    args = ['-d', ip]
    if action == 'cast':
        u = urlsplit(p['url'])
        if u.scheme not in ('http','https') or not u.hostname or u.username or u.password or any(ord(c)<32 for c in p['url']):
            raise ValueError('허용되지 않은 웹 주소입니다.')
        args += ['cast_site', p['url']]
    elif action == 'volume':
        v = float(p['volume'])
        if not 0 <= v <= 100:
            raise ValueError('음량 범위 오류')
        args += ['volume', str(int(v))]
    elif action in ('stop','status'):
        args += ['stop' if action == 'stop' else 'info']
    else:
        raise ValueError('지원하지 않는 명령입니다.')
    return args

def call_api(config, action, **values):
    response = requests.post(config['endpoint'], json={'key':config['agentKey'],'action':action,**values}, timeout=(10,45))
    response.raise_for_status()
    data = response.json()
    if not data.get('ok'):
        raise RuntimeError(data.get('error','서버 오류'))
    return data.get('data')

def run_command(config, command):
    args = validate_command(command, config['allowedIps'])
    # 셸 문자열을 사용하지 않습니다. URL은 하나의 인수로 전달됩니다.
    prefix = [sys.executable, '--catt'] if getattr(sys,'frozen',False) else [sys.executable,'-m','catt.cli']
    result = subprocess.run(prefix+args, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=75,
                            creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    return result.returncode == 0, (result.stdout+result.stderr)[-1800:]

def main():
    parser = argparse.ArgumentParser(description='JP Nest Hub 에이전트')
    parser.add_argument('--config',default=str(Path(sys.executable if getattr(sys,'frozen',False) else __file__).resolve().parent/'agent-config.json'))
    parser.add_argument('--once',action='store_true')
    args=parser.parse_args()
    path=Path(args.config).resolve()
    config=json.loads(path.read_text(encoding='utf-8-sig'))
    u=urlsplit(config['endpoint'])
    if u.scheme!='https' or u.hostname!='script.google.com' or not u.path.endswith('/exec'):
        raise ValueError('정식 GAS HTTPS 배포 주소가 필요합니다.')
    if len(config['agentKey'])<32 or not config.get('allowedIps'):
        raise ValueError('에이전트 키와 허용 기기 목록을 설정하세요.')
    logging.basicConfig(level=logging.INFO,format='%(asctime)s %(message)s',handlers=[logging.FileHandler(path.with_suffix('.log'),encoding='utf-8'),logging.StreamHandler()])
    # 프로세스 잠금: 같은 설정으로 두 에이전트가 실행되지 않게 합니다.
    lockfile=open(path.with_suffix('.lock'),'a+b')
    if os.name=='nt':
        import msvcrt
        lockfile.seek(0);lockfile.write(b'0');lockfile.flush();lockfile.seek(0)
        try: msvcrt.locking(lockfile.fileno(),msvcrt.LK_NBLCK,1)
        except OSError: raise RuntimeError('이미 실행 중인 에이전트가 있습니다.')
    journal=path.with_suffix('.journal.json')
    pending=json.loads(journal.read_text(encoding='utf-8')) if journal.exists() else None
    logging.info('에이전트를 시작했습니다. 창을 유지하세요. 종료: Ctrl+C')
    delay=10
    while True:
        try:
            if pending:
                call_api(config,'ack',**pending)
                journal.unlink(missing_ok=True);pending=None
            command=call_api(config,'poll')
            if command:
                # 실행 전에 기록합니다. 비정상 종료 시 같은 명령을 다시 실행하지 않습니다.
                pending={'id':command['id'],'success':False,'result':'이전 실행이 중단되어 실제 결과 확인이 필요합니다.'}
                journal.write_text(json.dumps(pending),encoding='utf-8')
                try: success,result=run_command(config,command)
                except Exception as exc: success,result=False,type(exc).__name__+': '+str(exc)
                pending={'id':command['id'],'success':success,'result':result}
                journal.write_text(json.dumps(pending),encoding='utf-8')
                call_api(config,'ack',**pending)
                journal.unlink(missing_ok=True);pending=None
                logging.info('명령 %s: %s',command['action'],'완료' if success else '실패')
            delay=10
            if args.once: break
        except KeyboardInterrupt: break
        except Exception as exc:
            # 키·요청 본문은 기록하지 않습니다.
            logging.error('연결 또는 처리 실패: %s',type(exc).__name__)
            if args.once: raise
            delay=min(delay*2,60)
        time.sleep(delay)

if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='--catt':
        from catt.cli import main as catt_main
        sys.argv=[sys.argv[0]]+sys.argv[2:]
        catt_main()
    else:
        main()
