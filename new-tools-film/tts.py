# Runs the library's edge-tts script with the sandbox HTTPS proxy (edge-tts ignores proxy env vars).
import os, sys, runpy, functools, edge_tts
edge_tts.Communicate.__init__ = functools.partialmethod(edge_tts.Communicate.__init__, proxy=os.environ.get('HTTPS_PROXY'))
sys.argv = [sys.argv[0]] + sys.argv[1:]
runpy.run_path(os.path.join(os.environ['LIB'], 'core/tts/tts_zh.py'), run_name='__main__')
